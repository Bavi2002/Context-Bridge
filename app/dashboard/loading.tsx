import styles from "./dashboard.module.css";

export default function Loading() {
  return (
    <div className={styles.pageContent} style={{ paddingTop: 28 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div className={styles.skeletonBox} style={{ width: "100%", height: 140, borderRadius: 12 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1.65fr 0.9fr", gap: 20 }}>
          <div className={styles.skeletonBox} style={{ width: "100%", height: 320, borderRadius: 12 }} />
          <div className={styles.skeletonBox} style={{ width: "100%", height: 320, borderRadius: 12 }} />
        </div>
      </div>
    </div>
  );
}
