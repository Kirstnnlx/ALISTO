import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type ChangeEvent,
} from "react";

type Props = {
  photos: File[];
  setPhotos: Dispatch<SetStateAction<File[]>>;
  onNext: () => void;
  onBack: () => void;
};

type FacingMode = "user" | "environment";

type IconName =
  | "camera"
  | "image"
  | "close"
  | "switch"
  | "arrow"
  | "back"
  | "check";

const MAX_PHOTOS = 3;

// CAMERA CONTROL ICONS

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      {name === "camera" && (
        <>
          <path d="M8 5L10 3H14L16 5H20A2 2 0 0 1 22 7V19A2 2 0 0 1 20 21H4A2 2 0 0 1 2 19V7A2 2 0 0 1 4 5Z" />
          <circle cx="12" cy="13" r="4" />
        </>
      )}

      {name === "image" && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="M3 17L9 11L14 16L17 13L21 17" />
        </>
      )}

      {name === "close" && <path d="M6 6L18 18M18 6L6 18" />}

      {name === "switch" && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M8 10H16L13 7M16 14H8L11 17" />
        </>
      )}

      {name === "arrow" && <path d="M4 12H20M14 6L20 12L14 18" />}

      {name === "back" && <path d="M20 12H4M10 6L4 12L10 18" />}

      {name === "check" && <path d="M5 12L10 17L19 7" />}
    </svg>
  );
}

// SUNSET FARM JOURNAL ILLUSTRATION

function CameraIllustration() {
  return (
    <svg
      viewBox="0 0 340 155"
      className="block h-auto w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="alisto-camera-sunset"
          x1="0%"
          y1="0%"
          x2="15%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FBE5D8" />
          <stop offset="100%" stopColor="#E5AA88" />
        </linearGradient>
      </defs>

      {/* Sunset sky */}

      <rect width="340" height="155" fill="url(#alisto-camera-sunset)" />

      {/* Setting sun */}

      <circle cx="265" cy="48" r="35" fill="#FCE2B6" />

      {/* Agricultural landscape */}

      <path d="M0 98Q84 27 168 95T340 75V155H0Z" fill="#C7AD93" />

      <path d="M0 114Q75 75 164 115T340 96V155H0Z" fill="#AD927A" />

      <path d="M0 139Q85 105 180 132T340 124V155H0Z" fill="#977F66" />

      {/* Farm field lines */}

      {[0, 1, 2, 3, 4].map((index) => (
        <path
          key={index}
          d={`M${index * 85 - 20} 155Q${
            index * 52 + 40
          } 137 ${index * 24 + 108} 127`}
          stroke="#D1B69B"
          strokeWidth="2"
          fill="none"
        />
      ))}

      {/* Polaroid crop photograph */}

      <g transform="translate(193 56) rotate(13)">
        <rect
          x="3"
          y="4"
          width="66"
          height="80"
          rx="3"
          fill="#795246"
          opacity=".12"
        />

        <rect width="66" height="80" rx="3" fill="#FFFDF6" stroke="#C9AE98" />

        <rect x="6" y="6" width="54" height="56" rx="2" fill="#D2D5B8" />

        <path
          d="M33 58V12"
          stroke="#63734F"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />

        <path d="M33 42C13 42 7 27 10 21C25 21 33 32 33 42Z" fill="#8A9A65" />

        <path d="M33 30C50 30 57 15 54 9C41 9 33 19 33 30Z" fill="#74885B" />

        <circle cx="21" cy="31" r="3" fill="#C9C9A5" />

        <circle cx="43" cy="19" r="2.5" fill="#C9C9A5" />

        <path
          d="M19 72H48"
          stroke="#B9A28C"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Realistic Fig camera */}
      <g transform="translate(72 24) rotate(-6 61 50)">
        <defs>
          <linearGradient
            id="alisto-fig-camera-body"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#92788E" />
            <stop offset="48%" stopColor="#796078" />
            <stop offset="100%" stopColor="#493548" />
          </linearGradient>

          <radialGradient id="alisto-fig-camera-lens" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#8DB9C7" />
            <stop offset="45%" stopColor="#536C87" />
            <stop offset="100%" stopColor="#392C3D" />
          </radialGradient>
        </defs>

        {/* Soft camera shadow */}
        <rect
          x="3"
          y="24"
          width="122"
          height="81"
          rx="12"
          fill="#392C3D"
          opacity=".18"
        />

        {/* Viewfinder */}
        <path
          d="M31 19L38 4H70L79 19Z"
          fill="#796078"
          stroke="#493548"
          strokeWidth="2.5"
        />

        {/* Shutter button */}
        <rect x="7" y="12" width="20" height="12" rx="3" fill="#92788E" />

        {/* Fig camera body */}
        <rect
          x="0"
          y="18"
          width="122"
          height="81"
          rx="12"
          fill="url(#alisto-fig-camera-body)"
          stroke="#493548"
          strokeWidth="3"
        />

        {/* Upper metallic highlight */}
        <path d="M4 32Q4 21 15 21H106Q118 21 118 32Z" fill="#B8A1AA" />

        {/* Golden flash */}
        <rect x="98" y="29" width="15" height="9" rx="2" fill="#FFE3A1" />

        {/* Outer lens rim */}
        <circle
          cx="64"
          cy="58"
          r="30"
          fill="#392C3D"
          stroke="#C5B4BD"
          strokeWidth="4"
        />

        {/* Inner lens rim */}
        <circle cx="64" cy="58" r="23" fill="#536C87" />

        {/* Realistic lens glass */}
        <circle cx="64" cy="58" r="17" fill="url(#alisto-fig-camera-lens)" />

        {/* Glass reflection */}
        <ellipse
          cx="56"
          cy="49"
          rx="9"
          ry="5"
          transform="rotate(-35 56 49)"
          fill="#D7EEF2"
          opacity=".9"
        />

        {/* Secondary lens reflection */}
        <circle cx="73" cy="67" r="3" fill="#8DB9C7" />

        {/* Camera body detail */}
        <path
          d="M13 84H28"
          stroke="#B8A1AA"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* Photography framing details */}

      <g fill="none" stroke="#FFF9EE" strokeWidth="2.5" strokeLinecap="round">
        <path d="M75 18H62V31M274 18H287V31M62 117V130H75M287 117V130H274" />

        <path d="M228 18V32M221 25H235" />
      </g>
    </svg>
  );
}

// COLORED ADD-PHOTO ILLUSTRATION

function AddPhotoIcon() {
  return (
    <svg
      viewBox="0 0 84 84"
      className="h-10 w-10 shrink-0 sm:h-12 sm:w-12"
      aria-hidden="true"
      fill="none"
    >
      {/* Shadow */}
      <ellipse cx="40" cy="76" rx="28" ry="4" fill="#D8C9B8" opacity=".6" />

      {/* Back photograph */}
      <rect
        x="22"
        y="8"
        width="48"
        height="60"
        rx="4"
        fill="#E8E2D8"
        stroke="#B8A48F"
        strokeWidth="1.8"
        transform="rotate(10 46 38)"
      />

      {/* Front photograph */}
      <rect
        x="10"
        y="10"
        width="52"
        height="64"
        rx="4"
        fill="#FFFFFF"
        stroke="#B8A48F"
        strokeWidth="1.8"
      />

      {/* Blue sky */}
      <rect x="15" y="15" width="42" height="44" rx="2" fill="#A8DCF2" />

      {/* Bright sun */}
      <circle cx="26" cy="26" r="7" fill="#FFD15A" />

      {/* Distant hills */}
      <path d="M15 48L29 33L43 46L49 36L57 46V59H15Z" fill="#91C46B" />

      {/* Green agricultural fields */}
      <path d="M15 53L28 43L40 51L49 44L57 51V59H15Z" fill="#4C984B" />

      <path
        d="M19 56L30 50M35 58L45 52"
        stroke="#B3D883"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Photo caption */}
      <path
        d="M25 66H46"
        stroke="#C7B39E"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Add photo button */}
      <circle
        cx="65"
        cy="64"
        r="14"
        fill="#50A65B"
        stroke="#FFFFFF"
        strokeWidth="3"
      />

      <path
        d="M56 60Q59 53 66 54"
        stroke="#A8DCA0"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      <path
        d="M65 57V71M58 64H72"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// COLORED PLANT LIGHTBULB ICON

function TipIcon() {
  return (
    <svg
      viewBox="0 0 84 84"
      className="h-11 w-11 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient
          id="alisto-tip-bulb"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FFF3B0" />
          <stop offset="55%" stopColor="#FFD15A" />
          <stop offset="100%" stopColor="#EAA132" />
        </linearGradient>

        <linearGradient id="alisto-tip-metal">
          <stop offset="0%" stopColor="#778995" />
          <stop offset="45%" stopColor="#D7E1E7" />
          <stop offset="100%" stopColor="#637681" />
        </linearGradient>
      </defs>

      {/* Golden light rays */}
      <g stroke="#EAB33E" strokeWidth="3" strokeLinecap="round">
        <path d="M42 2V8M15 10L21 16M3 34H10M69 10L63 16M74 34H81" />
      </g>

      {/* Glowing lightbulb */}
      <path
        d="M18 34C18 5 66 5 66 34C66 48 54 51 52 62H32C30 51 18 48 18 34Z"
        fill="url(#alisto-tip-bulb)"
        stroke="#C68B28"
        strokeWidth="2"
      />

      {/* Glass reflection */}
      <path
        d="M25 31Q25 19 36 16"
        stroke="#FFFCE2"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Plant stem */}
      <path
        d="M42 60V28"
        stroke="#39773C"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Left leaf */}
      <path
        d="M42 49Q23 47 24 33Q41 32 42 49Z"
        fill="#79C44B"
        stroke="#43883C"
        strokeWidth="1.5"
      />

      {/* Right leaf */}
      <path
        d="M42 40Q43 23 60 24Q60 39 42 40Z"
        fill="#42A653"
        stroke="#327D3D"
        strokeWidth="1.5"
      />

      {/* Natural leaf veins */}
      <path
        d="M27 36L40 46M57 27L44 38"
        stroke="#C7E99A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Metallic bulb base */}
      <rect
        x="30"
        y="61"
        width="24"
        height="8"
        rx="3"
        fill="url(#alisto-tip-metal)"
        stroke="#75858E"
        strokeWidth="1.4"
      />

      <rect
        x="32"
        y="70"
        width="20"
        height="6"
        rx="2.5"
        fill="url(#alisto-tip-metal)"
      />

      <path d="M36 78H48L45 82H39Z" fill="#53636E" />
    </svg>
  );
}

// COLORED INFORMATION ICON

function InformationIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-[19px] w-[19px] shrink-0"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient
          id="alisto-info-blue"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#7BD4F4" />
          <stop offset="50%" stopColor="#369ED6" />
          <stop offset="100%" stopColor="#2167AC" />
        </linearGradient>
      </defs>

      {/* Blue information badge */}
      <circle
        cx="16"
        cy="16"
        r="14"
        fill="url(#alisto-info-blue)"
        stroke="#286FA9"
        strokeWidth="1"
      />

      {/* Glossy highlight */}
      <path
        d="M6 12Q8 5 16 5"
        stroke="#C9F1FF"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Information symbol */}
      <circle cx="16" cy="10" r="2" fill="#FFFFFF" />

      <path
        d="M16 15V23"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

// POLAROID PHOTO PREVIEW

function PhotoPreview({
  photo,
  index,
  onRemove,
}: {
  photo: File;
  index: number;
  onRemove: () => void;
}) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(photo);

    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  return (
    <div
      className="
        min-w-0 rounded-[8px]
        border border-[#DDCFC1]
        bg-white p-[6px]
      "
    >
      <div
        className="
          relative aspect-square
          overflow-hidden rounded-[4px]
          bg-[#F5EEE6]
        "
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt={`Larawan ${index + 1}`}
            className="h-full w-full object-cover"
          />
        )}

        {/* Remove photo */}

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Alisin ang larawan ${index + 1}`}
          className="
            absolute right-1.5 top-1.5
            flex h-8 w-8 cursor-pointer
            items-center justify-center
            rounded-full border border-white/80
            bg-[#392C3D]/80 text-white
            transition-colors
            hover:bg-[#A44B40]
            focus-visible:outline-2
            focus-visible:outline-white
          "
        >
          <Icon name="close" size={14} />
        </button>
      </div>

      {/* Polaroid caption */}

      <p
        className="
          py-2 text-center text-[10px]
          font-medium text-[#795D44]
          sm:text-[11px]
        "
      >
        Larawan {index + 1}
      </p>
    </div>
  );
}

// MAIN COMPONENT

export default function FarmerReportCamera({
  photos,
  setPhotos,
  onNext,
  onBack,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [facingMode, setFacingMode] = useState<FacingMode>("environment");

  const [canSwitchCamera, setCanSwitchCamera] = useState(false);

  const photoLimitReached = photos.length >= MAX_PHOTOS;

  // RELEASE CAMERA STREAM

  function releaseStream() {
    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  // CLOSE CAMERA

  function stopCamera() {
    requestRef.current += 1;

    releaseStream();

    setCameraOpen(false);
    setCameraReady(false);
    setCameraLoading(false);
    setCapturing(false);
  }

  // CAMERA CLEANUP

  useEffect(() => {
    return () => {
      requestRef.current += 1;

      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      streamRef.current = null;
    };
  }, []);

  // RESUME CAMERA AFTER RETURNING FROM GALLERY

  useEffect(() => {
    if (!cameraOpen) return;

    function resumePreview() {
      const video = videoRef.current;

      if (
        document.visibilityState === "visible" &&
        video &&
        streamRef.current?.active
      ) {
        void video.play().catch(() => {
          // Browser may temporarily suspend playback.
        });
      }
    }

    window.addEventListener("focus", resumePreview);

    document.addEventListener("visibilitychange", resumePreview);

    return () => {
      window.removeEventListener("focus", resumePreview);

      document.removeEventListener("visibilitychange", resumePreview);
    };
  }, [cameraOpen]);

  // OPEN LIVE CAMERA

  async function openCamera(mode: FacingMode = facingMode) {
    if (photoLimitReached) return;

    setCameraError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Hindi magamit ang camera sa browser na ito.");

      return;
    }

    const requestId = ++requestRef.current;

    releaseStream();

    setCameraOpen(true);
    setCameraLoading(true);
    setCameraReady(false);
    setCapturing(false);
    setCanSwitchCamera(false);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: {
            ideal: mode,
          },
          width: {
            ideal: 1920,
          },
          height: {
            ideal: 1080,
          },
        },
        audio: false,
      });

      if (requestId !== requestRef.current) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });

        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        throw new Error("Camera preview unavailable");
      }

      video.srcObject = stream;

      await video.play();

      if (requestId !== requestRef.current) {
        return;
      }

      const actualFacingMode = stream
        .getVideoTracks()[0]
        ?.getSettings().facingMode;

      setFacingMode(
        actualFacingMode === "user" || actualFacingMode === "environment"
          ? actualFacingMode
          : mode,
      );

      setCameraReady(true);
      setCameraLoading(false);

      try {
        const devices = await navigator.mediaDevices.enumerateDevices();

        if (requestId === requestRef.current) {
          const cameras = devices.filter(
            (device) => device.kind === "videoinput",
          );

          setCanSwitchCamera(cameras.length > 1);
        }
      } catch {
        if (requestId === requestRef.current) {
          setCanSwitchCamera(false);
        }
      }
    } catch (error) {
      if (requestId !== requestRef.current) {
        return;
      }

      stopCamera();

      if (error instanceof DOMException) {
        if (error.name === "NotAllowedError") {
          setCameraError(
            "Hindi pinayagan ang paggamit ng camera. Payagan ito sa setting ng iyong browser.",
          );
        } else if (error.name === "NotFoundError") {
          setCameraError("Walang nahanap na camera sa iyong device.");
        } else if (error.name === "NotReadableError") {
          setCameraError(
            "Hindi mabuksan ang camera. Maaaring ginagamit ito ng ibang application.",
          );
        } else {
          setCameraError("Hindi mabuksan ang camera. Pakisubukang muli.");
        }
      } else {
        setCameraError("May problema sa pagbukas ng camera.");
      }
    }
  }

  // SWITCH FRONT AND REAR CAMERAS

  function switchCamera() {
    if (!canSwitchCamera || cameraLoading || capturing) {
      return;
    }

    const nextMode = facingMode === "environment" ? "user" : "environment";

    void openCamera(nextMode);
  }

  // CAPTURE THE VISIBLE 4:3 CAMERA PREVIEW

  function capturePhoto() {
    const video = videoRef.current;

    if (
      !video ||
      !cameraReady ||
      capturing ||
      photoLimitReached ||
      !video.videoWidth ||
      !video.videoHeight
    ) {
      return;
    }

    setCapturing(true);
    setCameraError("");

    const requestId = requestRef.current;

    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;

    const targetRatio = 4 / 3;
    const sourceRatio = sourceWidth / sourceHeight;

    let cropWidth = sourceWidth;
    let cropHeight = sourceHeight;
    let cropX = 0;
    let cropY = 0;

    if (sourceRatio > targetRatio) {
      cropWidth = sourceHeight * targetRatio;
      cropX = (sourceWidth - cropWidth) / 2;
    } else {
      cropHeight = sourceWidth / targetRatio;
      cropY = (sourceHeight - cropHeight) / 2;
    }

    const canvas = document.createElement("canvas");

    canvas.width = Math.round(Math.min(cropWidth, 1600));

    canvas.height = Math.round(canvas.width / targetRatio);

    const context = canvas.getContext("2d");

    if (!context) {
      setCapturing(false);

      setCameraError("Hindi makuha ang larawan. Pakisubukang muli.");

      return;
    }

    context.drawImage(
      video,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    canvas.toBlob(
      (blob) => {
        if (requestId !== requestRef.current) {
          return;
        }

        if (!blob) {
          setCapturing(false);

          setCameraError("Hindi makuha ang larawan. Pakisubukang muli.");

          return;
        }

        const photo = new File([blob], `alisto-${Date.now()}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });

        setPhotos((current) => [...current, photo].slice(0, MAX_PHOTOS));

        if (photos.length + 1 >= MAX_PHOTOS) {
          stopCamera();
        } else {
          setCapturing(false);
        }
      },
      "image/jpeg",
      0.9,
    );
  }

  // OPEN GALLERY WITHOUT CLOSING CAMERA

  function openGallery() {
    if (photoLimitReached || capturing) return;

    setCameraError("");

    fileInputRef.current?.click();
  }

  // HANDLE GALLERY UPLOAD

  function handlePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);

    event.target.value = "";

    if (!selectedFiles.length) return;

    setCameraError("");

    const availableSlots = MAX_PHOTOS - photos.length;

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];

    const validFiles = selectedFiles.filter((file) =>
      supportedTypes.includes(file.type),
    );

    if (!validFiles.length) {
      setCameraError("Pumili lamang ng JPG, PNG, o WebP na larawan.");

      return;
    }

    if (validFiles.length !== selectedFiles.length) {
      setCameraError("May ilang larawang hindi suportado ang format.");
    } else if (validFiles.length > availableSlots) {
      setCameraError("Hanggang 3 larawan lamang ang maaaring idagdag.");
    }

    setPhotos((current) => [...current, ...validFiles].slice(0, MAX_PHOTOS));

    if (photos.length + validFiles.length >= MAX_PHOTOS) {
      stopCamera();
    } else {
      const video = videoRef.current;

      if (video && streamRef.current?.active) {
        void video.play().catch(() => {
          // Playback resumes when browser regains focus.
        });
      }
    }
  }

  // REMOVE PHOTO

  function removePhoto(index: number) {
    setPhotos((current) =>
      current.filter((_, photoIndex) => photoIndex !== index),
    );

    setCameraError("");
  }

  // STEP NAVIGATION

  function handleNext() {
    stopCamera();
    onNext();
  }

  function handleBack() {
    stopCamera();
    onBack();
  }

  return (
    <div className="space-y-5">
      {/* HIDDEN GALLERY INPUT */}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* SECTION HEADING */}

      <header>
        <h2
          className="
            font-[family-name:var(--font-display)]
            text-[20px] font-extrabold
            leading-tight tracking-tight
            text-[#493D50]
            sm:text-[23px]
          "
        >
          Larawan ng Pananim
        </h2>

        {/* OPTIONAL PHOTO NOTICE */}

        <div className="mt-2 flex items-center gap-1.5">
          <InformationIcon />

          <p className="text-[11px] leading-relaxed text-[#795D44] sm:text-[12px]">
            Opsyonal ang paglalagay ng larawan.
          </p>
        </div>
      </header>

      {/* SUNSET CAMERA CARD */}

      {!cameraOpen && (
        <section
          className="
            overflow-hidden rounded-[20px]
            border border-[#E3CDBB]
            bg-[#FCF0E7]
          "
        >
          {/* Illustrated agricultural landscape */}

          <CameraIllustration />

          {/* Camera action */}

          <div
            className="
              flex flex-col items-center
              gap-3 px-4 pb-4 pt-3
              text-center sm:px-5 sm:pb-5
            "
          >
            <h3
              className="
                text-[13px] font-bold
                leading-snug text-[#795246]
                sm:text-[15px]
              "
            >
              {photoLimitReached
                ? "Kumpleto na ang mga larawan"
                : "Kunan ang apektadong pananim"}
            </h3>

            <button
              type="button"
              onClick={() => void openCamera()}
              disabled={photoLimitReached}
              className="
                group flex min-h-[46px] w-full
                cursor-pointer items-center
                justify-center gap-2.5
                rounded-[12px]
                border border-[#493548]
                bg-[#493548]
                px-4 py-3
                text-[13px] font-bold text-white
                transition-all duration-200
                hover:bg-[#392C3D]
                active:scale-[0.98]
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[#493548]
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <Icon name={photoLimitReached ? "check" : "camera"} size={19} />

              {photoLimitReached ? "Kumpleto na" : "Buksan ang Camera"}
            </button>
          </div>
        </section>
      )}

      {/* LIVE CAMERA VIEW */}

      <div
        className={`
          overflow-hidden rounded-[18px]
          bg-[#302936]
          ${cameraOpen ? "block" : "hidden"}
        `}
      >
        {/* Fixed 4:3 preview */}

        <div
          className="
            relative aspect-[4/3] w-full
            overflow-hidden bg-[#252128]
          "
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="
              absolute inset-0 block
              h-full w-full
              object-cover object-center
            "
          />

          {/* Framing guide */}

          {cameraReady && (
            <svg
              viewBox="0 0 320 240"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="
                pointer-events-none
                absolute inset-0
                h-full w-full
              "
            >
              <path
                d="M48 65V42H71
                   M249 42H272V65
                   M48 175V198H71
                   M249 198H272V175"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity=".85"
              />
            </svg>
          )}

          {/* Camera loading */}

          {cameraLoading && (
            <div
              role="status"
              className="
                absolute inset-0 flex
                flex-col items-center
                justify-center gap-3
                bg-[#252128] text-white
              "
            >
              <span
                className="
                  h-7 w-7 animate-spin
                  rounded-full border-2
                  border-white/20
                  border-t-white
                "
              />

              <span className="text-[12px]">Binubuksan ang camera...</span>
            </div>
          )}

          {/* Close camera */}

          <button
            type="button"
            onClick={stopCamera}
            aria-label="Isara ang camera"
            className="
              absolute right-3 top-3
              flex h-9 w-9 cursor-pointer
              items-center justify-center
              rounded-full bg-black/45
              text-white transition-colors
              hover:bg-black/70
            "
          >
            <Icon name="close" size={18} />
          </button>

          {/* Camera photo count */}

          <span
            className="
              absolute left-3 top-3
              rounded-full bg-black/45
              px-3 py-1.5
              text-[11px] font-semibold
              text-white
            "
          >
            {photos.length}/{MAX_PHOTOS}
          </span>
        </div>

        {/* CAMERA CONTROLS */}

        <div
          className="
            grid grid-cols-3
            items-center justify-items-center
            bg-[#302936] px-4 py-3.5
          "
        >
          {/* Gallery — bottom left */}

          <button
            type="button"
            onClick={openGallery}
            disabled={photoLimitReached || capturing}
            aria-label="Pumili ng larawan"
            className="
              flex h-11 w-11 cursor-pointer
              items-center justify-center
              rounded-[12px]
              border border-white/15
              bg-white/[0.07] text-white
              transition-colors
              hover:bg-white/15
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            <Icon name="image" size={21} />
          </button>

          {/* Capture — center */}

          <button
            type="button"
            onClick={capturePhoto}
            disabled={!cameraReady || capturing || photoLimitReached}
            aria-label="Kunan ng larawan"
            className="
              flex h-[58px] w-[58px]
              cursor-pointer items-center
              justify-center rounded-full
              border-2 border-white
              p-1 transition-transform
              active:scale-90
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            <span className="h-full w-full rounded-full bg-white" />
          </button>

          {/* Switch camera — bottom right */}

          <button
            type="button"
            onClick={switchCamera}
            disabled={!canSwitchCamera || cameraLoading || capturing}
            aria-label="Palitan ang camera"
            className="
              flex h-11 w-11 cursor-pointer
              items-center justify-center
              rounded-[12px]
              border border-white/15
              bg-white/[0.07] text-white
              transition-colors
              hover:bg-white/15
              disabled:cursor-not-allowed
              disabled:opacity-30
            "
          >
            <Icon name="switch" size={22} />
          </button>
        </div>
      </div>

      {/* LIVE CAMERA INSTRUCTION */}

      {cameraOpen && (
        <p
          className="
            text-center text-[11px]
            leading-relaxed text-[#795D44]
          "
        >
          {capturing
            ? "Kinukuha ang larawan..."
            : "Itapat ang camera sa apektadong pananim."}
        </p>
      )}

      {/* CAMERA ERROR */}

      {cameraError && (
        <div
          role="alert"
          className="
            flex items-start gap-2
            rounded-[12px]
            border border-[#A44B40]/20
            bg-[#FFF3EE] p-3
            text-[12px] leading-relaxed
            text-[#A44B40]
          "
        >
          <InformationIcon />

          <span>{cameraError}</span>
        </div>
      )}

      {/* PHOTO JOURNAL COLLECTION */}

      <section className="space-y-3">
        {/* Collection heading */}

        <div className="flex items-center justify-between gap-2">
          <h3
            className="
              text-[15px] font-extrabold
              text-[#493D50]
              sm:text-[17px]
            "
          >
            Mga Kuha Mo
          </h3>

          <span
            aria-live="polite"
            className={`
              text-[12px] font-medium
              tabular-nums
              ${photoLimitReached ? "text-[#608447]" : "text-[#795D44]"}
            `}
          >
            {photos.length} sa {MAX_PHOTOS}
          </span>
        </div>

        {/* Polaroid photo slots */}

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {Array.from({ length: MAX_PHOTOS }).map((_, index) => {
            const photo = photos[index];

            if (photo) {
              return (
                <PhotoPreview
                  key={`${photo.name}-${index}`}
                  photo={photo}
                  index={index}
                  onRemove={() => removePhoto(index)}
                />
              );
            }

            return (
              <button
                key={`empty-${index}`}
                type="button"
                onClick={() => {
                  if (!cameraOpen) {
                    void openCamera();
                  }
                }}
                disabled={cameraOpen}
                aria-label={`Magdagdag ng larawan ${index + 1}`}
                className="
                    group min-w-0
                    cursor-pointer rounded-[8px]
                    border border-[#DDCFC1]
                    bg-white p-[6px]
                    text-center transition-all
                    duration-200
                    hover:border-[#B79B86]
                    active:scale-[0.98]
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-[#796078]
                    disabled:cursor-default
                  "
              >
                {/* Empty photo area */}

                <span
                  className="
                      flex aspect-square
                      items-center justify-center
                      rounded-[4px]
                      bg-[#F5EEE6]
                      transition-colors
                      group-hover:bg-[#F0E4D8]
                    "
                >
                  <AddPhotoIcon />
                </span>

                {/* Polaroid caption */}

                <span
                  className="
                      block py-2 text-center
                      text-[10px] font-medium
                      text-[#795D44]
                      sm:text-[11px]
                    "
                >
                  Larawan {index + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* Completed photo collection */}

        {photoLimitReached && (
          <div
            className="
              flex items-center gap-1.5
              text-[11px] font-semibold
              text-[#608447]
            "
          >
            <Icon name="check" size={15} />
            Kumpleto na ang 3 larawan.
          </div>
        )}
      </section>

      {/* PHOTOGRAPHY REMINDER */}

      <div
        className="
          flex items-center gap-3
          rounded-[12px]
          border border-[#E9DCCB]
          bg-[#F8F0E6]
          px-3 py-3
          sm:px-4
        "
      >
        <TipIcon />

        <div className="min-w-0">
          <h3
            className="
              text-[12px] font-bold
              leading-snug text-[#795246]
              sm:text-[13px]
            "
          >
            Munting Paalala
          </h3>

          <p
            className="
              mt-1 text-[11px]
              leading-relaxed text-[#795D44]
              sm:text-[12px]
            "
          >
            Kunan nang malapitan at malinaw.
          </p>
        </div>
      </div>

      {/* NEXT STEP */}

      <button
        type="button"
        onClick={handleNext}
        disabled={capturing}
        className="
          group relative flex
          min-h-[56px] w-full
          cursor-pointer items-center
          justify-center overflow-hidden
          rounded-[14px]
          border border-[#587717]
          bg-[#65851D]
          px-5 py-3 text-white
          shadow-[0_5px_14px_rgba(69,95,20,0.17)]
          transition-all duration-200
          hover:-translate-y-[2px]
          hover:bg-[#587717]
          active:scale-[0.99]
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        <span
          className="
            relative flex w-full
            items-center justify-center gap-3
          "
        >
          <span
            className="
              text-center text-[13px]
              font-bold sm:text-sm
            "
          >
            Susunod: Kumpirmahin ang Ulat
          </span>

          <span
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-full
              border border-white/25
              bg-white/15
              transition-transform
              group-hover:translate-x-1
            "
          >
            <Icon name="arrow" size={17} />
          </span>
        </span>
      </button>

      {/* PREVIOUS STEP */}

      <button
        type="button"
        onClick={handleBack}
        className="
          flex min-h-[40px] w-full
          cursor-pointer items-center
          justify-center gap-2
          rounded-lg py-2
          text-[12px] font-semibold
          text-[#795D44]
          transition-colors
          hover:text-[#493548]
        "
      >
        <Icon name="back" size={16} />
        Bumalik sa Detalye
      </button>
    </div>
  );
}
