"use client";

import { PHONE_MAX_DIGITS, SOCIAL_VALUE_MAX_LENGTH } from "@/app/constants";
import type { SocialEditorProps, SocialSettings } from "../types";
import styles from "../page.module.css";

export default function SocialEditor({ social, onChange }: SocialEditorProps) {
  function updateField(field: keyof SocialSettings, value: string) {
    onChange({
      ...social,
      [field]: value,
    });
  }

  return (
    <section className={styles.settingsSection}>
      <h2 className={styles.optionSelectedTitle}>Redes sociales y contacto</h2>
      <p className={styles.optionSelectedDescription}>
        Configurá los canales de contacto y enlaces a tus redes.
      </p>
      <div className={`surface-card ${styles.serviceCard}`}>
        <label>
          WhatsApp (solo números con código de país, ej: 54911...)
          <input
            type="tel"
            placeholder="5491176606137"
            maxLength={PHONE_MAX_DIGITS}
            value={social?.whatsapp ?? ""}
            onChange={(event) =>
              updateField(
                "whatsapp",
                event.currentTarget.value.replace(/\D/g, ""),
              )
            }
          />
        </label>
        <label>
          Instagram (usuario o URL)
          <input
            type="text"
            placeholder="https://instagram.com/almaestudio"
            maxLength={SOCIAL_VALUE_MAX_LENGTH}
            value={social?.instagram ?? ""}
            onChange={(event) => updateField("instagram", event.currentTarget.value)}
          />
        </label>
        <label>
          TikTok (usuario o URL)
          <input
            type="text"
            placeholder="https://tiktok.com/@almaestudio"
            maxLength={SOCIAL_VALUE_MAX_LENGTH}
            value={social?.tiktok ?? ""}
            onChange={(event) => updateField("tiktok", event.currentTarget.value)}
          />
        </label>
        <label>
          Formulario de reseñas de Google
          <input
            type="url"
            placeholder="https://forms.gle/idDelFormulario"
            maxLength={SOCIAL_VALUE_MAX_LENGTH}
            value={social?.googleReviews ?? ""}
            onChange={(event) =>
              updateField("googleReviews", event.currentTarget.value)
            }
          />
        </label>
      </div>
    </section>
  );
}