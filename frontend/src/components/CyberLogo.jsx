import { useId } from 'react';

/**
 * The store logo: a black hat hacker. Fedora, face lost in shadow, two glowing eyes, and a coat whose
 * lapels open into a V. Black on a neon disc, so it stays readable at icon size on any background.
 * Motion is CSS (see "Cyber logo" in styles.css).
 */
export default function CyberLogo({ size = 44 }) {
  const clip = `${useId().replace(/:/g, '')}-disc`; // ids must be unique, the logo appears several times on the page
  return (
    <svg className="cy" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false">
      <defs><clipPath id={clip}><circle cx="50" cy="50" r="49" /></clipPath></defs>
      <circle className="cy-ghost cy-ghost-c" cx="50" cy="50" r="49" fill="#26e7ff" />
      <circle className="cy-ghost cy-ghost-m" cx="50" cy="50" r="49" fill="#ff3df2" />
      <circle cx="50" cy="50" r="49" fill="#d7ff3f" />

      <g clipPath={`url(#${clip})`}>
        {/* coat with a turned-up collar; the gap between the lapels is the V */}
        <path d="M4 100 L12 84 L25 77 L22 60 L33 67 L50 95 L67 67 L78 60 L75 77 L88 84 L96 100Z" fill="#0a0d07" />
        <path d="M34 48 H66 L64 66 L50 82 L36 66Z" fill="#0a0d07" />
        <path className="cy-eyes" d="M37 56 L48 60.5 L45 65 L39.5 62.5Z M63 56 L52 60.5 L55 65 L60.5 62.5Z" />
      </g>

      {/* closes the disc under the dark coat */}
      <circle cx="50" cy="50" r="47" fill="none" stroke="#d7ff3f" strokeWidth="4" />

      <g className="cy-hat">
        <path d="M29 40 C30 22 34 11 42 12 C46 12.5 48 16 50 16 C52 16 54 12.5 58 12 C66 11 70 22 71 40Z" fill="#0a0d07" />
        <path d="M29.5 33 C42 37 58 37 70.5 33 L71 40 C58 44 42 44 29 40Z" fill="#fff" />
        <path d="M7 37 C18 42 28 40 50 41.5 C72 40 82 42 93 37 C90 49 72 54 50 54 C28 54 10 49 7 37Z" fill="#0a0d07" />
      </g>
    </svg>
  );
}
