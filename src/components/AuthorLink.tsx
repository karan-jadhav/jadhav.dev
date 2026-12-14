import Link from "next/link";

export function AuthorLink() {
  return (
    <Link className="author-link" href="/" transitionTypes={["nav-back"]}>
      <svg
        width="25"
        height="25"
        viewBox="0 0 28 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M14 1v26M1 14h26M5 5l18 18M5 23 23 5M9 2l10 24M2 19 26 9M2 9l24 10M9 26 19 2" />
      </svg>
      Karan Jadhav
    </Link>
  );
}
