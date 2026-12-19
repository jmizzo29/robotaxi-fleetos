const NIGHT_COMMAND = {
  jpeg: '/landing/night-command.jpg',
  webp: null,
  imageClass: 'absolute inset-0 h-full w-full object-cover object-[center_70%]',
};

const CHARGING_DEPOT = {
  jpeg: '/landing/charging-depot.jpg',
  webp: '/landing/charging-depot.webp',
  // Phones only see a slice of the 16:9 depot; keep the lead Cybercab and the next stall in frame.
  // A slight scale creates vertical room so the row can sit above the CTAs.
  imageClass:
    'absolute inset-0 h-full w-full object-cover object-[22%_50%] max-sm:origin-[24%_60%] max-sm:scale-[1.08] sm:object-[26%_52%] md:object-[28%_52%] lg:object-[center_52%]',
};

/** Full-bleed night photograph. Type sits on this. */
export default function LandingHeroAmbience({ scene = 'night' }) {
  const depot = scene === 'depot';
  const photo = depot ? CHARGING_DEPOT : NIGHT_COMMAND;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {photo.webp ? (
        <picture className="absolute inset-0 block h-full w-full">
          <source srcSet={photo.webp} type="image/webp" />
          <img src={photo.jpeg} alt="" className={photo.imageClass} />
        </picture>
      ) : (
        <img src={photo.jpeg} alt="" className={photo.imageClass} />
      )}
      {depot ? (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,11,0.74)_0%,rgba(8,9,11,0.28)_18%,rgba(8,9,11,0.18)_34%,rgba(8,9,11,0.36)_50%,rgba(8,9,11,0.58)_76%,rgba(8,9,11,0.92)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_74%_50%_at_50%_42%,rgba(8,9,11,0.58)_0%,rgba(8,9,11,0.26)_50%,transparent_76%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_95%_62%_at_50%_108%,rgba(8,9,11,0.62)_0%,transparent_56%)]" />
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
