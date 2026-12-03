"use client";

import Link, { useLinkStatus } from "next/link";
import { FiArrowRight } from "react-icons/fi";
import type { SuccessStateProps } from "@/app/Appoinments/types";
import Loading from "@/components/Loading";
import styles from "./SuccessState.module.css";

function SuccessStateActionContent({ actionLabel }: { actionLabel: string }) {
  const { pending } = useLinkStatus();

  if (pending) {
    return <Loading label="Volviendo..." inline />;
  }

  return (
    <>
      {actionLabel}
      <FiArrowRight aria-hidden="true" />
    </>
  );
}

export default function SuccessState({
  icon,
  title,
  description,
  actionLabel = "Volver al inicio",
  actionHref = "/",
  variant = "success",
}: SuccessStateProps) {
  const iconClassName =
    variant === "danger"
      ? `${styles.successIcon} ${styles.dangerIcon}`
      : styles.successIcon;
  return (
    <section className={styles.successStateContainer} aria-live="polite">
      <div className={styles.success} role="status">
        <span className={iconClassName} aria-hidden="true">
          {icon}
        </span>
        <h2>{title}</h2>
        <p>{description}</p>
        <Link className="primary-button" href={actionHref}>
          <SuccessStateActionContent actionLabel={actionLabel} />
        </Link>
      </div>
    </section>
  );
}