import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

export default function QRScanner({ onScan }) {
  const [mode, setMode] = useState('camera');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [fileError, setFileError] = useState('');
  const [fileLoading, setFileLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [lastScannedFile, setLastScannedFile] = useState(null);

  const containerId = 'qr-reader-container';

  const scannerRef = useRef(null);
  const cameraRunningRef = useRef(false);
  const mountedRef = useRef(false);

  const fileInputRef = useRef(null);

  const lastScanRef = useRef({
    text: '',
    time: 0,
  });

  // Make camera operations happen one at a time.
  const operationQueueRef = useRef(Promise.resolve());

  const enqueue = (operation) => {
    const next = operationQueueRef.current
      .catch(() => {})
      .then(operation)
      .catch((error) => {
        console.warn('QR scanner operation failed:', error);
      });

    operationQueueRef.current = next;

    return next;
  };

  // --------------------------------------------------
  // GET SCANNER INSTANCE
  // --------------------------------------------------
  const getScanner = () => {
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode(containerId, {
        verbose: false,
      });
    }

    return scannerRef.current;
  };

  // --------------------------------------------------
  // GET CAMERAS
  // --------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    Html5Qrcode.getCameras()
      .then((devices) => {
        if (cancelled) return;

        if (devices && devices.length > 0) {
          setCameras(devices);

          setSelectedCameraId(devices[0].id);
        }
      })
      .catch((error) => {
        console.warn('Could not access camera list:', error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // --------------------------------------------------
  // STOP CAMERA
  // --------------------------------------------------
  const stopCameraRaw = async () => {
    const scanner = scannerRef.current;

    if (!scanner || !cameraRunningRef.current) {
      if (mountedRef.current) {
        setIsCameraActive(false);
      }

      return;
    }

    try {
      await scanner.stop();

      console.log('Camera stopped successfully');
    } catch (error) {
      console.warn('Error stopping camera:', error);
    }

    cameraRunningRef.current = false;

    if (mountedRef.current) {
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    return enqueue(stopCameraRaw);
  };

  // --------------------------------------------------
  // START CAMERA
  // --------------------------------------------------
  const startCameraRaw = async (cameraId) => {
    if (!mountedRef.current) return;

    setCameraError('');

    try {
      const scanner = getScanner();

      // If camera is already running, stop it first.
      if (cameraRunningRef.current) {
        await stopCameraRaw();
      }

      if (!mountedRef.current) return;

      // Make sure the container exists.
      const container = document.getElementById(containerId);

      if (!container) {
        throw new Error('QR scanner container was not found.');
      }

      // Make container visible BEFORE html5-qrcode starts.
      container.style.display = 'block';

      const cameraConfig = cameraId
        ? {
            deviceId: {
              exact: cameraId,
            },
          }
        : {
            facingMode: 'environment',
          };

      console.log('Starting camera...');

      await scanner.start(
        cameraConfig,
        {
          fps: 10,
          qrbox: {
            width: 220,
            height: 220,
          },
          aspectRatio: 1.777778,
        },

        // QR FOUND
        (decodedText) => {
          if (!mountedRef.current) return;

          const now = Date.now();

          // Prevent the same QR from triggering repeatedly.
          if (
            decodedText === lastScanRef.current.text &&
            now - lastScanRef.current.time < 3000
          ) {
            return;
          }

          lastScanRef.current = {
            text: decodedText,
            time: now,
          };

          console.log('QR detected:', decodedText);

          onScan(decodedText);
        },

        // QR SEARCHING
        () => {}
      );

      cameraRunningRef.current = true;

      if (mountedRef.current) {
        setIsCameraActive(true);
      }

      console.log('Camera started successfully');
    } catch (error) {
      console.error('Failed to start camera:', error);

      cameraRunningRef.current = false;

      if (mountedRef.current) {
        setIsCameraActive(false);

        setCameraError(
          typeof error === 'string'
            ? error
            : error?.message ||
                'Could not access camera. Please allow camera permissions.'
        );
      }
    }
  };

  const startCamera = (cameraId = selectedCameraId) => {
    return enqueue(() => startCameraRaw(cameraId));
  };

  // --------------------------------------------------
  // COMPONENT MOUNT / UNMOUNT
  // --------------------------------------------------
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      // Stop only.
      // DO NOT call clear() here.
      stopCameraRaw();
    };
  }, []);

  // --------------------------------------------------
  // CAMERA MODE EFFECT
  // --------------------------------------------------
  useEffect(() => {
    if (mode !== 'camera') {
      return;
    }

    // Wait until React has rendered the camera container.
    const timer = setTimeout(() => {
      if (mountedRef.current) {
        startCamera();
      }
    }, 300);

    return () => {
      clearTimeout(timer);

      stopCamera();
    };
  }, [mode]);

  // --------------------------------------------------
  // TAB CHANGE
  // --------------------------------------------------
  const handleTabChange = async (newMode) => {
    if (newMode === mode) return;

    if (newMode === 'file') {
      await stopCamera();

      if (!mountedRef.current) return;

      setCameraError('');
      setFileError('');
      setMode('file');
    } else {
      setFileError('');
      setCameraError('');
      setMode('camera');
    }
  };

  // --------------------------------------------------
  // IMAGE FILE SCANNING
  // --------------------------------------------------
  const processImageFile = async (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFileError(
        'Please select a valid image file (PNG, JPG, JPEG, WEBP).'
      );

      return;
    }

    setFileLoading(true);
    setFileError('');
    setLastScannedFile(file.name);

    try {
      // Camera must be stopped before scanning image.
      await stopCamera();

      if (!mountedRef.current) return;

      const scanner = getScanner();

      console.log('Scanning image:', file.name);

      const decodedText = await scanner.scanFile(
        file,
        false
      );

      if (decodedText && mountedRef.current) {
        console.log('QR found in image:', decodedText);

        onScan(decodedText);
      }
    } catch (error) {
      console.warn('QR file scan error:', error);

      if (mountedRef.current) {
        setFileError(
          'No QR code found in this image. Please select a clearer image with a visible QR code.'
        );
      }
    } finally {
      if (mountedRef.current) {
        setFileLoading(false);
      }
    }
  };

  // --------------------------------------------------
  // FILE INPUT
  // --------------------------------------------------
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      processImageFile(file);
    }

    // Allow same file to be selected again.
    event.target.value = '';
  };

  // --------------------------------------------------
  // DRAG & DROP
  // --------------------------------------------------
  const handleDrop = (event) => {
    event.preventDefault();

    setDragActive(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      processImageFile(file);
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------
  return (
    <div className="qr-scanner-widget">

      {/* =========================================
          TABS
      ========================================= */}
      <div className="qr-scanner-tabs">

        <button
          type="button"
          className={`qr-scanner-tab ${
            mode === 'camera' ? 'active' : ''
          }`}
          onClick={() => handleTabChange('camera')}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>

          Scan with Camera
        </button>

        <button
          type="button"
          className={`qr-scanner-tab ${
            mode === 'file' ? 'active' : ''
          }`}
          onClick={() => handleTabChange('file')}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <rect
              x="3"
              y="3"
              width="18"
              height="18"
              rx="2"
            />

            <circle
              cx="8.5"
              cy="8.5"
              r="1.5"
            />

            <polyline points="21 15 16 10 5 21" />
          </svg>

          Scan an Image File
        </button>

      </div>

      {/* =========================================
          IMPORTANT:
          CAMERA CONTAINER IS ALWAYS MOUNTED
          WHEN CAMERA MODE IS ACTIVE.
      ========================================= */}
      {mode === 'camera' && (
        <div
          id={containerId}
          style={{
            width: '100%',
            maxWidth: 380,
            minHeight: 280,
            margin: '0 auto',
            borderRadius: 8,
            overflow: 'hidden',
            background: '#000',
          }}
        />
      )}

      {/* =========================================
          CAMERA SECTION
      ========================================= */}
      {mode === 'camera' && (
        <div className="qr-camera-section">

          {/* CAMERA ERROR */}
          {cameraError && (
            <div className="qr-alert error">

              <p
                style={{
                  margin: '0 0 8px',
                }}
              >
                {cameraError}
              </p>

              <button
                type="button"
                className="btn outline"
                style={{
                  fontSize: 13,
                  padding: '6px 12px',
                }}
                onClick={() => startCamera()}
              >
                Retry Camera
              </button>

            </div>
          )}

          {/* CAMERA NOT RUNNING */}
          {!isCameraActive && !cameraError && (
            <div className="qr-stopped-box">

              <div className="qr-icon-placeholder">
                📷
              </div>

              <p
                style={{
                  margin: '8px 0 14px',
                  color: 'var(--muted)',
                  fontSize: 14,
                }}
              >
                Camera is currently stopped
              </p>

              <button
                type="button"
                className="btn"
                onClick={() => startCamera()}
              >
                Start Camera
              </button>

            </div>
          )}

          {/* CAMERA CONTROLS */}
          {isCameraActive && (
            <div
              style={{
                marginTop: 14,
                display: 'flex',
                gap: 8,
                justifyContent: 'center',
                flexWrap: 'wrap',
              }}
            >

              <button
                type="button"
                className="btn outline danger-outline"
                style={{
                  fontSize: 13,
                  padding: '6px 14px',
                }}
                onClick={() => stopCamera()}
              >
                Stop Camera
              </button>

              {/* CAMERA SELECTOR */}
              {cameras.length > 1 && (
                <select
                  className="input"
                  style={{
                    width: 'auto',
                    marginBottom: 0,
                    padding: '6px 10px',
                    fontSize: 13,
                  }}
                  value={selectedCameraId}
                  onChange={(event) => {
                    const cameraId =
                      event.target.value;

                    setSelectedCameraId(cameraId);

                    startCamera(cameraId);
                  }}
                >
                  {cameras.map((camera) => (
                    <option
                      key={camera.id}
                      value={camera.id}
                    >
                      {camera.label ||
                        `Camera ${camera.id.slice(
                          0,
                          5
                        )}...`}
                    </option>
                  ))}
                </select>
              )}

            </div>
          )}

        </div>
      )}

      {/* =========================================
          FILE MODE
      ========================================= */}
      {mode === 'file' && (
        <div className="qr-file-section">

          <div
            className={`qr-dropzone ${
              dragActive ? 'dragover' : ''
            } ${
              fileLoading ? 'loading' : ''
            }`}
            onDragOver={(event) => {
              event.preventDefault();

              setDragActive(true);
            }}
            onDragLeave={() => {
              setDragActive(false);
            }}
            onDrop={handleDrop}
            onClick={() =>
              fileInputRef.current?.click()
            }
          >

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              style={{
                display: 'none',
              }}
              onChange={handleFileChange}
            />

            {fileLoading ? (
              <div className="qr-loading-spinner">

                <div className="spinner" />

                <p
                  style={{
                    margin: '8px 0 0',
                    fontSize: 13,
                  }}
                >
                  Scanning image for QR code...
                </p>

              </div>
            ) : (
              <>
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--coral)"
                  strokeWidth="1.75"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />

                  <polyline points="17 8 12 3 7 8" />

                  <line
                    x1="12"
                    y1="3"
                    x2="12"
                    y2="15"
                  />
                </svg>

                <p
                  style={{
                    margin: '8px 0 4px',
                    fontWeight: 600,
                    color: 'var(--ink)',
                    fontSize: 14,
                  }}
                >
                  Click to select QR code image
                </p>

                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: 'var(--muted)',
                  }}
                >
                  or drag & drop here (PNG, JPG, WEBP)
                </p>
              </>
            )}

          </div>

          {/* SELECTED FILE */}
          {lastScannedFile && !fileLoading && (
            <p
              style={{
                fontSize: 12,
                color: 'var(--muted)',
                marginTop: 8,
                textAlign: 'center',
              }}
            >
              Selected:{' '}
              <strong>{lastScannedFile}</strong>
            </p>
          )}

          {/* FILE ERROR */}
          {fileError && (
            <div
              className="qr-alert error"
              style={{
                marginTop: 12,
              }}
            >
              {fileError}
            </div>
          )}

        </div>
      )}

    </div>
  );
}