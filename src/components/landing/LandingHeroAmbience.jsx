const NIGHT_COMMAND = {
  jpeg: '/landing/night-command.jpg',
  webp: null,
  imageClass: 'absolute inset-0 h-full w-full object-cover object-[center_70%]',
};

const OPEN_BAY_DAY = {
  jpeg: '/landing/opt2-day.jpg',
  webp: '/landing/opt2-day.webp',
  // Desktop keeps the existing crop. Phones center the two Cybercabs and skyline without extra scale.
  imageClass:
    'absolute inset-0 h-full w-full object-cover object-[22%_50%] [filter:brightness(1)_contrast(1.03)_saturate(1.04)] max-sm:object-[50%_56%] max-sm:scale-100 sm:object-[26%_52%] md:object-[28%_52%] lg:object-[center_52%]',
};

/** Full-bleed night photograph. Type sits on this. */
export default function LandingHeroAmbience({ scene = 'night' }) {
  const depot = scene === 'depot';
  const photo = depot ? OPEN_BAY_DAY : NIGHT_COMMAND;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {photo.webp ? (
        <picture className="absolute inset-0 block h-full w-full">
          <source srcSet={photo.webp} type="image/webp" />
          <img
            src={photo.jpeg}
            alt=""
            className={photo.imageClass}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      ) : (
        <img
          src={photo.jpeg}
          alt=""
          className={photo.imageClass}
          fetchPriority="high"
          decoding="async"
        />
      )}
      {depot ? (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,11,0.55)_0%,rgba(8,9,11,0.14)_16%,rgba(8,9,11,0.06)_30%,rgba(8,9,11,0.10)_52%,rgba(8,9,11,0.30)_76%,rgba(8,9,11,0.80)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_66%_50%_at_50%_44%,rgba(8,9,11,0.70)_0%,rgba(8,9,11,0.44)_52%,transparent_80%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_100%,rgba(8,9,11,0.50)_0%,transparent_60%)]" />
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,11,0.55)_0%,rgba(8,9,11,0.18)_38%,rgba(8,9,11,0.42)_62%,rgba(8,9,11,0.88)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_78%,transparent_20%,rgba(8,9,11,0.45)_100%)]" />
        </>
      )}
    </div>
  );
}
