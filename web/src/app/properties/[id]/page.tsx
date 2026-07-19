"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AdBanner, AdSidebar } from "@/components/AdBanner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { FavoriteButton } from "@/components/FavoriteButton";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/context";
import { getExchangeRate, getProperty, createReview, updateReview, deleteReview, createConversation, getPropertyImages, getVisitSlots, bookVisitSlot, getPriceHistory, getCommuneInfoByName, getReviewsForUser, mediaUrl } from "@/lib/api";
import { badgeLabel, badgeVariant, formatCdf, formatUsd } from "@/lib/format";
import type { Property, PropertyImage, VisitSlot, PriceHistoryEntry, CommuneInfo, Review } from "@/lib/types";

type Props = { params: { id: string } };

export default function PropertyDetailPage({ params }: Props) {
  const { token, user, isAuthenticated } = useAuth();
  const { t } = useI18n();
  const [property, setProperty] = useState<Property | null>(null);
  const [rate, setRate] = useState(2800);
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewSent, setReviewSent] = useState(false);
  const [editingReview, setEditingReview] = useState(false);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [sending, setSending] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  const [slots, setSlots] = useState<VisitSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [bookingMsg, setBookingMsg] = useState("");
  const [booked, setBooked] = useState(false);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [showPriceHistory, setShowPriceHistory] = useState(false);
  const [communeInfo, setCommuneInfo] = useState<CommuneInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getProperty(params.id)
      .then((p) => { if (!cancelled) setProperty(p); })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Bien introuvable");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    getExchangeRate().then((r) => { if (!cancelled) setRate(r.rate); }).catch(() => {});
    getPropertyImages(params.id).then((imgs) => { if (!cancelled) setImages(imgs); }).catch(() => {});
    getPriceHistory(params.id).then((h) => { if (!cancelled) setPriceHistory(h); }).catch(() => {});
    return () => { cancelled = true; };
  }, [params.id]);

  useEffect(() => {
    if (property?.commune) getCommuneInfoByName(property.commune).then(setCommuneInfo).catch(() => {});
  }, [property?.commune]);

  useEffect(() => {
    if (!token || !property?.owner?.id || !user) return;
    getReviewsForUser(property.owner.id).then(reviews => {
      const mine = reviews.find(r => r.reviewer_id === user.id);
      if (mine) {
        setMyReview(mine);
        setComment(mine.comment || "");
        setRating(mine.rating);
        setReviewSent(true);
      }
    }).catch(() => {});
  }, [token, property?.owner?.id]);

  const loadSlots = async () => {
    try { setSlots(await getVisitSlots(params.id)); } catch {}
  };

  const handleReview = async () => {
    if (!token || !property?.owner) return;
    setSending(true);
    try {
      if (myReview) {
        await updateReview(token, myReview.id, { rating, comment: comment || undefined });
        setEditingReview(false);
      } else {
        await createReview(token, { revieweeId: property.owner.id, propertyId: property.id, rating, comment: comment || undefined });
      }
      setReviewSent(true);
    } catch { alert("Erreur"); }
    setSending(false);
  };

  const handleDeleteReview = async () => {
    if (!token || !myReview) return;
    if (!confirm("Supprimer votre avis ?")) return;
    try {
      await deleteReview(token, myReview.id);
      setMyReview(null);
      setReviewSent(false);
      setEditingReview(false);
      setComment("");
      setRating(5);
    } catch { alert("Erreur"); }
  };

  const handleContact = async () => {
    if (!token || !property?.owner) return;
    try {
      const conv = await createConversation(token, property.owner.id, property.id);
      setMsgSent(true);
      window.location.href = `/messagerie/${conv.id}`;
    } catch {}
  };

  const handleBookVisit = async () => {
    if (!token || !selectedSlot) return;
    try {
      await bookVisitSlot(token, selectedSlot, bookingMsg || undefined);
      setBooked(true);
    } catch { alert("Erreur de réservation"); }
  };

  const whatsappUrl = property
    ? `https://wa.me/?text=${encodeURIComponent(`${t.whatsapp.message} ${typeof window !== "undefined" ? window.location.href : ""}`)}`
    : "#";

  if (loading) {
    return (
      <AppShell title="Chargement…" showNav={false}>
        <p className="text-sm text-gray-400">Chargement du bien…</p>
      </AppShell>
    );
  }

  if (error || !property) {
    return (
      <AppShell title="Bien introuvable" showNav={false}>
        <p className="text-sm text-gray-500">{error || "Ce bien n'existe pas."}</p>
        <Link href="/search" className="mt-4 block text-gold underline">Retour</Link>
      </AppShell>
    );
  }

  const cdf = property.priceCdf ?? property.priceUsd * rate;

  return (
    <AppShell subtitle="Détail du bien" title={property.title} showNav={false}>
      <div className="mb-2.5 overflow-hidden rounded-card bg-gradient-to-br from-cream to-[#FDDFA0]">
        {images.length > 0 ? (
          <div className="flex snap-x snap-mandatory gap-0 overflow-x-auto">
            {images.map((img) => {
              const src = mediaUrl(img.url);
              const isVideo = img.media_type === "video";
              return (
                <div key={img.id} className="relative h-[180px] w-full shrink-0 snap-center">
                  {isVideo ? (
                    <video src={src} controls className="h-full w-full object-cover" preload="metadata" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={property.title} className="h-full w-full object-cover" />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-[105px] items-center justify-center text-5xl">
            <span>{property.emoji}</span>
          </div>
        )}
        {images.length > 1 && (
          <p className="py-1 text-center text-[9px] text-gray-400">
            {images.length} médias — faites défiler
          </p>
        )}
      </div>

      <div className="mb-1 flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-ink">{property.title}</div>
          <div className="text-[10px] text-gray-500">📍 {property.addressDetail || property.commune}, {property.commune}</div>
        </div>
        <Badge variant={badgeVariant(property.verificationBadge)}>{badgeLabel(property.verificationBadge)}</Badge>
      </div>
      <div className="mb-1 text-lg font-bold text-gold">
        {formatUsd(property.priceUsd)}
        {property.listingType === "rent" && (
          <span className="text-[10px] font-normal text-gray-400"> / mois</span>
        )}
      </div>
      <div className="mb-2.5 text-[11px] text-gray-500">≈ {formatCdf(cdf)}</div>
      <div className="mb-2.5 flex flex-wrap gap-1">
        {property.bedrooms > 0 && <Badge variant="neutral" className="text-[8px]">{property.bedrooms} {t.property.bedrooms}</Badge>}
        {property.bathrooms > 0 && <Badge variant="neutral" className="text-[8px]">{property.bathrooms} {property.bathrooms > 1 ? t.property.bathrooms : t.property.bathroom}</Badge>}
        {property.areaSqm && <Badge variant="neutral" className="text-[8px]">{property.areaSqm}m²</Badge>}
        {(property.amenities || []).map((a) => <Badge key={a} variant="neutral" className="text-[8px]">{a}</Badge>)}
      </div>

      <AdSidebar position="sidebar" className="mb-2" />

      {property.owner && (
        <div className="mb-2 rounded-card border border-sand p-3">
          <div className="section-label mb-2">{t.property.certified}</div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-sm font-bold text-gold">
              {property.owner.initials}
            </div>
            <div className="flex-1">
              <div className="text-[11px] font-semibold">{property.owner.name}</div>
              <div className="text-[9px] text-gray-500">{property.owner.rating} ⭐</div>
            </div>
            <Badge variant="success" className="text-[8px]">✓ {t.property.verified}</Badge>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Link href={isAuthenticated ? "/escrow" : `/login?redirect=/properties/${property.id}`}>
          <Button>🔒 {t.property.escrow}</Button>
        </Link>
        <FavoriteButton propertyId={property.id} />
        {isAuthenticated ? (
          <Button variant="secondary" onClick={handleContact}>
            {msgSent ? "✓ Message envoyé" : `💬 ${t.property.contact}`}
          </Button>
        ) : (
          <Link href={`/login?redirect=/properties/${property.id}`}>
            <Button variant="secondary">💬 {t.property.contact}</Button>
          </Link>
        )}
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
          <Button variant="secondary">📱 {t.whatsapp.share}</Button>
        </a>
      </div>

      {/* Visit booking */}
      <div className="mt-4 rounded-card border border-sand p-3">
        <div className="section-label mb-2">{t.visit.title}</div>
        {booked ? (
          <p className="text-xs text-green-600">✓ {t.visit.visitConfirmed}</p>
        ) : (
          <>
            <button type="button" onClick={loadSlots} className="text-[10px] text-gold mb-2 underline">Charger les créneaux</button>
            {slots.length > 0 && (
              <select value={selectedSlot} onChange={(e) => setSelectedSlot(e.target.value)}
                className="w-full rounded-card border border-sand px-2 py-1.5 text-[10px] outline-none mb-2">
                <option value="">Choisir un créneau</option>
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>{new Date(s.date).toLocaleDateString()} {s.start_time?.slice(0, 5)}-{s.end_time?.slice(0, 5)}</option>
                ))}
              </select>
            )}
            <input value={bookingMsg} onChange={(e) => setBookingMsg(e.target.value)} placeholder="Message (optionnel)"
              className="w-full rounded-card border border-sand px-2 py-1.5 text-[10px] outline-none mb-2" />
            {isAuthenticated ? (
              <Button onClick={handleBookVisit} disabled={!selectedSlot}>{t.visit.confirmVisit}</Button>
            ) : (
              <Link href={`/login?redirect=/properties/${property.id}`}><Button>{t.common.login}</Button></Link>
            )}
          </>
        )}
      </div>

      {/* Reviews */}
      {isAuthenticated && property.owner && (
        <div className="mt-4 rounded-card border border-sand p-3">
          <div className="section-label mb-2">{t.property.review}</div>
          {reviewSent && !editingReview ? (
            <div className="space-y-2">
              <p className="text-xs text-green-600">✓ Avis envoyé. Merci !</p>
              <div className="flex gap-2">
                <button onClick={() => { setEditingReview(true); }} className="text-[10px] text-gold underline">Modifier</button>
                <button onClick={handleDeleteReview} className="text-[10px] text-red-500 underline">Supprimer</button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)}
                    className={`text-lg ${n <= rating ? "text-gold" : "text-gray-300"}`}>★</button>
                ))}
              </div>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)}
                placeholder="Votre commentaire..." rows={2}
                className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold mb-2" />
              <div className="flex gap-2">
                <Button onClick={handleReview} disabled={sending}>{sending ? "..." : myReview ? "Mettre à jour" : t.common.send}</Button>
                {editingReview && <Button variant="secondary" onClick={() => { setEditingReview(false); setComment(myReview?.comment || ""); setRating(myReview?.rating || 5); }}>Annuler</Button>}
              </div>
            </>
          )}
        </div>
      )}

      {/* Price history */}
      {priceHistory.length > 0 && (
        <div className="mt-4 rounded-card border border-sand p-3">
          <button type="button" onClick={() => setShowPriceHistory(!showPriceHistory)}
            className="section-label mb-1 flex items-center gap-1">
            {t.priceHistory.title} {showPriceHistory ? "▲" : "▼"}
          </button>
          {showPriceHistory && (
            <div className="space-y-1">
              {priceHistory.map((ph, i) => (
                <div key={i} className="flex justify-between items-center text-[10px]">
                  <span className="text-gray-500">{new Date(ph.created_at).toLocaleDateString()}</span>
                  <span className="font-semibold">{formatUsd(Number(ph.price_usd))}</span>
                  {ph.reason && <span className="text-gray-400">{ph.reason}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Neighborhood info */}
      {communeInfo && (
        <div className="mt-4 rounded-card border border-sand p-3">
          <div className="section-label mb-1">{t.neighborhood.title} — {communeInfo.commune}</div>
          {communeInfo.description && <p className="text-[9px] text-gray-600 mb-2">{communeInfo.description}</p>}
          <div className="grid grid-cols-2 gap-1 text-[9px]">
            {communeInfo.schools && <div><span className="font-semibold">🎓 {t.neighborhood.schools}:</span> {communeInfo.schools}</div>}
            {communeInfo.hospitals && <div><span className="font-semibold">🏥 {t.neighborhood.hospitals}:</span> {communeInfo.hospitals}</div>}
            {communeInfo.markets && <div><span className="font-semibold">🏪 {t.neighborhood.market}:</span> {communeInfo.markets}</div>}
            {communeInfo.security && <div><span className="font-semibold">🛡 {t.neighborhood.security}:</span> {communeInfo.security}</div>}
            {communeInfo.transport && <div><span className="font-semibold">🚌 {t.neighborhood.transport}:</span> {communeInfo.transport}</div>}
            {communeInfo.banks && <div><span className="font-semibold">🏦 {t.neighborhood.banks}:</span> {communeInfo.banks}</div>}
          </div>
        </div>
      )}

      <AdBanner position="property_detail" className="mt-3" />
      <div className="mt-3 flex justify-between">
        <Link href={`/signalement?propertyId=${property.id}`} className="text-[10px] text-alert">⚠ {t.property.report}</Link>
        <Link href="/search" className="text-[10px] text-gold">← {t.common.back}</Link>
      </div>
    </AppShell>
  );
}
