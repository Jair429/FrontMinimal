import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { registerUser } from "../../api/auth";
import styles from "./Auth.module.css";
import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";

function validate(values) {
    const errors = {};

    if (!values.name.trim()) errors.name = "El nombre es obligatorio.";
    if (!values.lastname.trim())
        errors.lastname = "El apellido es obligatorio.";

    if (!values.email.trim()) errors.email = "El correo es obligatorio.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
        errors.email = "Ingresa un correo válido.";
    }

    if (!values.password) errors.password = "La contraseña es obligatoria.";
    else if (values.password.length < 6) {
        errors.password = "La contraseña debe tener al menos 6 caracteres.";
    }

    if (!values.confirmPassword)
        errors.confirmPassword = "Confirma tu contraseña.";
    else if (values.confirmPassword !== values.password) {
        errors.confirmPassword = "Las contraseñas no coinciden.";
    }

    return errors;
}

export default function Register() {
    const navigate = useNavigate();
    const location = useLocation();

    const from = useMemo(() => {
        // Preserve redirect destination if user came from a protected route
        return location.state?.from || "/";
    }, [location.state]);

    const [values, setValues] = useState({
        name: "",
        lastname: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const [touched, setTouched] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");
    const [success, setSuccess] = useState("");

    const errors = useMemo(() => validate(values), [values]);
    const hasErrors = Object.keys(errors).length > 0;

    function setField(name, value) {
        setValues((s) => ({ ...s, [name]: value }));
    }

    function onBlurField(name) {
        setTouched((s) => ({ ...s, [name]: true }));
    }

    async function onSubmit(e) {
        e.preventDefault();
        setFormError("");
        setSuccess("");

        // mark all fields as touched to show validation
        setTouched({
            name: true,
            lastname: true,
            email: true,
            password: true,
            confirmPassword: true,
        });

        if (hasErrors) return;

        setSubmitting(true);
        try {
            await registerUser({
                name: values.name.trim(),
                lastname: values.lastname.trim(),
                email: values.email.trim().toLowerCase(),
                password: values.password,
            });

            // Backend doesn't auto-login on register (based on your spec).
            // We guide user to login.
            setSuccess("Cuenta creada. Ahora puedes iniciar sesión.");
            setTimeout(() => {
                navigate("/login", { replace: true, state: { from } });
            }, 800);
        } catch (err) {
            const msg =
                err?.response?.data?.message ||
                err?.normalizedMessage ||
                err?.message ||
                "No se pudo crear la cuenta.";
            setFormError(msg);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className={styles.page}>
            <div className={styles.shell}>
                <header className={styles.header}>
                    <h1 className={styles.title}>Crear cuenta</h1>
                    <p className={styles.subtitle}>
                        Regístrate para guardar tu carrito, realizar el pago y
                        ver tu historial de compras.
                    </p>
                </header>

                <form className={styles.form} onSubmit={onSubmit}>
                    <div className={styles.grid}>
                        <TextField
                            label="Nombre"
                            name="name"
                            placeholder="Tu nombre"
                            autoComplete="given-name"
                            value={values.name}
                            onChange={(e) => setField("name", e.target.value)}
                            onBlur={() => onBlurField("name")}
                            error={touched.name ? errors.name : ""}
                            required
                        />

                        <TextField
                            label="Apellido"
                            name="lastname"
                            placeholder="Tu apellido"
                            autoComplete="family-name"
                            value={values.lastname}
                            onChange={(e) =>
                                setField("lastname", e.target.value)
                            }
                            onBlur={() => onBlurField("lastname")}
                            error={touched.lastname ? errors.lastname : ""}
                            required
                        />

                        <TextField
                            label="Correo"
                            name="email"
                            type="email"
                            placeholder="correo@dominio.com"
                            autoComplete="email"
                            value={values.email}
                            onChange={(e) => setField("email", e.target.value)}
                            onBlur={() => onBlurField("email")}
                            error={touched.email ? errors.email : ""}
                            required
                        />

                        <TextField
                            label="Contraseña"
                            name="password"
                            type="password"
                            placeholder="Mínimo 6 caracteres"
                            autoComplete="new-password"
                            value={values.password}
                            onChange={(e) =>
                                setField("password", e.target.value)
                            }
                            onBlur={() => onBlurField("password")}
                            error={touched.password ? errors.password : ""}
                            required
                        />

                        <TextField
                            label="Confirmar contraseña"
                            name="confirmPassword"
                            type="password"
                            placeholder="Repite tu contraseña"
                            autoComplete="new-password"
                            value={values.confirmPassword}
                            onChange={(e) =>
                                setField("confirmPassword", e.target.value)
                            }
                            onBlur={() => onBlurField("confirmPassword")}
                            error={
                                touched.confirmPassword
                                    ? errors.confirmPassword
                                    : ""
                            }
                            required
                        />
                    </div>

                    {formError ? (
                        <div className={styles.errorBox} role="alert">
                            <div className={styles.errorTitle}>
                                No se pudo registrar
                            </div>
                            <div className={styles.errorText}>{formError}</div>
                        </div>
                    ) : null}

                    {success ? (
                        <div className={styles.successBox} role="status">
                            {success}
                        </div>
                    ) : null}

                    <div className={styles.actions}>
                        <Button
                            variant="primary"
                            fullWidth
                            type="submit"
                            disabled={submitting}
                        >
                            {submitting ? "Creando cuenta..." : "Crear cuenta"}
                        </Button>

                        <div className={styles.alt}>
                            <span className={styles.altText}>
                                ¿Ya tienes cuenta?
                            </span>{" "}
                            <Link
                                className={styles.link}
                                to="/login"
                                state={{ from }}
                            >
                                Iniciar sesión
                            </Link>
                        </div>

                        <div className={styles.back}>
                            <Link className={styles.backLink} to="/">
                                Volver al catálogo
                            </Link>
                        </div>
                    </div>
                </form>

                <footer className={styles.footer}>
                    <p className={styles.footerText}>
                        Al registrarte aceptas una experiencia de compra
                        minimalista y segura.
                    </p>
                </footer>
            </div>
        </div>
    );
}
