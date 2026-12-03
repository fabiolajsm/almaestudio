import Loading from "@/components/Loading";
import styles from "./loading.module.css";

export default function LoadingAppointments() {
  return (
    <main className="site-shell">
      <div className={styles.loadingState}>
        <Loading label="Cargando..." />
      </div>
    </main>
  );
}
