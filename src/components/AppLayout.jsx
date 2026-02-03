import React from "react";
import { Outlet } from "react-router-dom";
import styles from "./AppLayout.module.css";

/**
 * AppLayout
 * - Provides consistent page spacing + max-width container
 * - Keeps NavBar (and other persistent UI) outside of routed pages
 *
 * Usage:
 * <Route element={<AppLayout header={<NavBar ... />} />}>
 *   <Route index element={<Home />} />
 *   ...
 * </Route>
 */
export default function AppLayout({ header = null, footer = null }) {
  return (
    <div className={styles.shell}>
      {header ? <div className={styles.header}>{header}</div> : null}

      <main className={styles.main} role="main">
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>

      {footer ? <footer className={styles.footer}>{footer}</footer> : null}
    </div>
  );
}
