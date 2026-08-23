const Event = require('../models/Event');
const Participant = require('../models/Participant');
const Attendance = require('../models/Attendance');
const { asyncHandler } = require('../middleware/errorHandler');

// Groq's API is OpenAI-compatible and uses a simple Bearer key (gsk_...),
// avoiding the widespread issue where Google's newer "AQ."-prefixed Gemini
// keys fail against the standard generativelanguage.googleapis.com REST
// endpoint. Groq is also very fast, which matters for a live demo.
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

// @route GET /api/ai/insights?eventId=...
// Gathers real attendance data (counts, check-in time distribution, late
// arrivals) and sends it to an LLM to generate a natural-language summary
// and actionable recommendations — genuine AI applied to the event data,
// not just a static stats page.
// Builds a solid, readable summary from the raw numbers without calling any
// AI service — used as a safety net during a live demo so this page never
// shows a bare error message if the AI call fails for any reason.
const buildFallbackInsight = (d) => {
  const lines = [
    `${d.checkedIn} of ${d.totalRegistered} registered participants checked in (${d.attendanceRate}% attendance rate), with ${d.noShows} no-show${d.noShows === 1 ? '' : 's'}.`,
  ];
  if (d.lateArrivals > 0) {
    lines.push(`${d.lateArrivals} participant${d.lateArrivals === 1 ? '' : 's'} arrived late.`);
  }
  if (d.attendanceRate < 70 && d.totalRegistered > 0) {
    lines.push('Recommendation: send a reminder email 24 hours before the event to reduce no-shows.');
  } else if (d.totalRegistered > 0) {
    lines.push('Recommendation: attendance was strong — consider this event format again.');
  }
  if (d.lateArrivals > 0) {
    lines.push('Recommendation: open check-in earlier to reduce late arrivals.');
  }
  return lines.join(' ');
};

const getAttendanceInsights = asyncHandler(async (req, res) => {
  const { eventId } = req.query;
  if (!eventId) return res.status(400).json({ message: 'eventId is required' });

  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const [totalParticipants, attendanceRecords] = await Promise.all([
    Participant.countDocuments({ eventId }),
    Attendance.find({ eventId }).sort({ checkInTime: 1 }),
  ]);

  const checkedIn = attendanceRecords.length;
  const late = attendanceRecords.filter((a) => a.status === 'late').length;
  const checkInTimes = attendanceRecords.map((a) => new Date(a.checkInTime).toLocaleTimeString());

  const dataSummary = {
    eventTitle: event.title,
    eventDate: event.date,
    eventTime: event.time,
    capacity: event.capacity,
    totalRegistered: totalParticipants,
    checkedIn,
    noShows: totalParticipants - checkedIn,
    lateArrivals: late,
    attendanceRate: totalParticipants ? Math.round((checkedIn / totalParticipants) * 100) : 0,
    firstFiveCheckInTimes: checkInTimes.slice(0, 5),
    lastFiveCheckInTimes: checkInTimes.slice(-5),
  };

  const prompt = `You are an event operations analyst. Given this real attendance data for a college event, write a short, clear summary (3-4 sentences) of how the check-in process went, followed by 2-3 specific, actionable recommendations for the next event. Be concrete and reference the actual numbers. Data: ${JSON.stringify(dataSummary)}`;

  if (!process.env.GROQ_API_KEY) {
    return res.status(200).json({
      data: dataSummary,
      insight: buildFallbackInsight(dataSummary),
      aiGenerated: false,
    });
  }

  try {
    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Groq API error (${response.status}): ${errorBody}`);
    }

    const result = await response.json();
    const insight = result.choices?.[0]?.message?.content || buildFallbackInsight(dataSummary);
    res.json({ data: dataSummary, insight, aiGenerated: true });
  } catch (err) {
    console.error('AI insight generation failed:', err.message);
    res.status(200).json({
      data: dataSummary,
      insight: buildFallbackInsight(dataSummary),
      aiGenerated: false,
    });
  }
});

module.exports = { getAttendanceInsights };
