import { Link, NavLink, useNavigate } from "react-router-dom";
import styles from "./NavBar.module.css";

/**
 * Minimal, H&M-inspired top navigation:
 * - Left: brand
 * - Center: primary links
 * - Right: auth actions + cart badge
 *
 * Props:
 * - cartCount?: number
 * - isAuthed?: boolean
 * - userRole?: string | null
 * - onLogout?: () => void
 */
export default function NavBar({
    cartCount = 0,
    isAuthed = false,
    userRole = null,
    onLogout,
}) {
    const navigate = useNavigate();

    const handleLogout = () => {
        if (typeof onLogout === "function") onLogout();
        navigate("/login");
    };

    const isStaffRole =
        userRole === "admin" ||
        userRole === "moderador" ||
        userRole === "empleado";

    const activeClassName = ({ isActive }) =>
        isActive ? `${styles.link} ${styles.active}` : styles.link;

    return (
        <header className={styles.header}>
            <div className={styles.inner}>
                <div className={styles.left}>
                    <Link
                        to="/"
                        className={styles.brand}
                        aria-label="Ir a inicio"
                    >
                        MINIMAL<span className={styles.brandDot}>.</span>
                    </Link>
                </div>

                <nav
                    className={styles.center}
                    aria-label="Navegación principal"
                >
                    <NavLink to="/" className={activeClassName} end>
                        Productos
                    </NavLink>

                    {isAuthed && isStaffRole ? (
                        <NavLink
                            to="/admin/products"
                            className={activeClassName}
                        >
                            Admin
                        </NavLink>
                    ) : null}

                    {isAuthed ? (
                        <>
                            <NavLink to="/cart" className={activeClassName}>
                                Carrito
                                {cartCount > 0 ? (
                                    <span
                                        className={styles.badge}
                                        aria-label={`${cartCount} items`}
                                    >
                                        {cartCount}
                                    </span>
                                ) : null}
                            </NavLink>

                            <NavLink to="/orders" className={activeClassName}>
                                Mis compras
                            </NavLink>
                        </>
                    ) : (
                        <NavLink to="/login" className={activeClassName}>
                            Carrito
                        </NavLink>
                    )}
                </nav>

                <div className={styles.right}>
                    {userRole ? (
                        <span className={styles.role} title="Rol">
                            {userRole}
                        </span>
                    ) : null}

                    {!isAuthed ? (
                        <>
                            <NavLink to="/login" className={activeClassName}>
                                Ingresar
                            </NavLink>
                            <NavLink to="/register" className={activeClassName}>
                                Crear cuenta
                            </NavLink>
                        </>
                    ) : (
                        <button
                            type="button"
                            className={styles.logoutBtn}
                            onClick={handleLogout}
                        >
                            Cerrar sesión
                        </button>
                    )}
                </div>
            </div>

            <div className={styles.rule} />
        </header>
    );
}
