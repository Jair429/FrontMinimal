import { Link } from "react-router-dom";
import styles from "./ProductCard.module.css";

/**
 * ProductCard
 * Minimal, H&M-inspired: big image, clean typography, quiet actions.
 *
 * Expected product shape (based on common Express/Mongo patterns):
 * - _id or id
 * - name (or title)
 * - price (number)
 * - currency (optional)
 * - images: [url] (optional) OR imageUrl (optional)
 * - brand, category (optional)
 * - stock (optional)
 */
export default function ProductCard({ product }) {
  if (!product) return null;

  const id = product._id ?? product.id;
  const name = product.name ?? product.title ?? "Producto";
  const brand = product.brand ?? "";
  const category = product.category ?? "";
  const price = product.price;
  const currency = (product.currency ?? "PEN").toUpperCase();

  const primaryImage =
    (Array.isArray(product.images) && product.images[0]) ||
    product.imageUrl ||
    product.image ||
    null;

  const inStock =
    typeof product.stock === "number" ? product.stock > 0 : true;

  const formattedPrice =
    typeof price === "number"
      ? new Intl.NumberFormat("es-PE", {
          style: "currency",
          currency: currency === "PEN" ? "PEN" : currency,
          maximumFractionDigits: 2,
        }).format(price)
      : null;

  return (
    <article className={styles.card} aria-label={name}>
      <Link className={styles.mediaLink} to={id ? `/products/${id}` : "#"}>
        <div className={styles.media} aria-hidden="true">
          {primaryImage ? (
            <img
              className={styles.image}
              src={primaryImage}
              alt={name}
              loading="lazy"
            />
          ) : (
            <div className={styles.imageFallback}>
              <span className={styles.fallbackText}>Sin imagen</span>
            </div>
          )}

          {!inStock && <span className={styles.badge}>Agotado</span>}
        </div>
      </Link>

      <div className={styles.body}>
        <div className={styles.topRow}>
          <h3 className={styles.title}>
            <Link className={styles.titleLink} to={id ? `/products/${id}` : "#"}>
              {name}
            </Link>
          </h3>

          {formattedPrice && (
            <div className={styles.price} aria-label={`Precio ${formattedPrice}`}>
              {formattedPrice}
            </div>
          )}
        </div>

        {(brand || category) && (
          <div className={styles.meta}>
            {brand && <span className={styles.metaItem}>{brand}</span>}
            {brand && category && <span className={styles.dot} aria-hidden="true">•</span>}
            {category && <span className={styles.metaItem}>{category}</span>}
          </div>
        )}

        <div className={styles.actions}>
          <Link
            className={styles.cta}
            to={id ? `/products/${id}` : "#"}
            aria-disabled={!id}
          >
            Ver detalle
          </Link>
        </div>
      </div>
    </article>
  );
}
