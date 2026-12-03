"use client";

import { useLinkStatus } from "next/link";
import { FiArrowRight } from "react-icons/fi";
import styles from "./ActionCard.module.css";

export default function ActionCardLinkStatus() {
  const { pending } = useLinkStatus();

  return (
    <span
      className={`${styles.arrow} ${pending ? styles.pending : ""}`}
      aria-hidden="true"
    >
      {!pending && <FiArrowRight />}
    </span>
  );
}
