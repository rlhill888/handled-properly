import Sparkles from "@/components/Sparkles";
import styles from "./Footer.module.css";

type FooterProps = {
  brandName?: string;
};

export default function Footer({ brandName = "Handled Properly" }: FooterProps) {
  return (
    <footer className={styles.footer}>
      <Sparkles />

      <div className={styles.brand}>
        <span className={styles.logoMark} aria-hidden="true" />
        <span className={styles.logoText}>{brandName.toUpperCase()}</span>
      </div>
      <p className={styles.copy}>
        © {new Date().getFullYear()} {brandName}. All rights reserved.
      </p>
    </footer>
  );
}
