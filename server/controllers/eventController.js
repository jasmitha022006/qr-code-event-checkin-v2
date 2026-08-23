const Event = require('../models/Event');
const { asyncHandler } = require('../middleware/errorHandler');

// @route POST /api/events (admin)
const createEvent = asyncHandler(async (req, res) => {
  const { title, description, date, time, venue, capacity, googleFormLink } = req.body;
  const event = await Event.create({
    title,
    description,
    date,
    time,
    venue,
    capacity,
    googleFormLink: googleFormLink || '',
    createdBy: req.user._id,
  });
  res.status(201).json(event);
});

// @route GET /api/events (public/authenticated - list with basic filters)
const getEvents = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (search) filter.title = { $regex: search, $options: 'i' };

  const events = await Event.find(filter).sort({ date: 1 });
  res.json(events);
});

// @route GET /api/events/:id
const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json(event);
});

// @route PUT /api/events/:id (admin)
const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json(event);
});

// @route DELETE /api/events/:id (admin)
const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json({ message: 'Event deleted' });
});

module.exports = { createEvent, getEvents, getEventById, updateEvent, deleteEvent };
