import Image from 'next/image';
import Link from 'next/link';
import LiveCategoryOffers from '../categories/live-category-offers';

export default function EditorialDeals({ id, title, image, captionLabel, captionTitle, categorySlug, imageSide = 'left' }) {
  return (
    <section className="editorial-deals" id={id} aria-labelledby={`${id}-title`}>
      <div className="editorial-container">
        <div className="latest-title-row editorial-heading">
          <h2 id={`${id}-title`}>{title}</h2>
          <Link className="text-link" href={`/categories/${categorySlug}`}>View all offers</Link>
        </div>
        <div className={`editorial-layout editorial-image-${imageSide}`}>
          <div className="editorial-visual">
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              sizes="(min-width: 1200px) 370px, (min-width: 1024px) 33vw, 100vw"
              className="editorial-image"
            />
            <div className="editorial-caption">
              <span>{captionLabel}</span>
              <p>{captionTitle}</p>
            </div>
          </div>
          <div className="editorial-offers">
            <LiveCategoryOffers slug={categorySlug} categoryName={title} mode="embedded" layout="editorial" limit={3} />
          </div>
        </div>
      </div>
    </section>
  );
}
