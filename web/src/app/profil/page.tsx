"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { Badge } from "@/components/Badge";
import { LoginMethods } from "@/components/LoginMethods";
import { useAuth } from "@/contexts/AuthContext";
import { deleteMyAccount, getUserProfile, updateUserProfile } from "@/lib/api";
import { roleLabel } from "@/lib/labels";
import type { AdminUser } from "@/lib/types";

export default function ProfilPage() {
  const { token, isAuthenticated, logout, user } = useAuth();
  const [profile, setProfile] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [avatarInitials, setAvatarInitials] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    getUserProfile(token).then((p) => {
      setProfile(p);
      setFullName(p.full_name || "");
      setAvatarInitials(p.avatar_initials || "");
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  const handleSave = async () => {
    if (!token) return;
    setSaving(true); setSaved(false);
    try {
      await updateUserProfile(token, { fullName, avatarInitials });
      setSaved(true);
    } catch { alert("Erreur"); }
    setSaving(false);
  };

  const handleDeleteAccount = async () => {
    if (!token) return;
    const confirmation = prompt(
      "Suppression définitive du compte : vos données personnelles seront effacées et vos annonces archivées. " +
      "Tapez SUPPRIMER pour confirmer."
    );
    if (confirmation?.trim().toUpperCase() !== "SUPPRIMER") return;
    try {
      await deleteMyAccount(token);
      alert("Votre compte a été supprimé.");
      logout();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Erreur lors de la suppression");
    }
  };

  if (!isAuthenticated) {
    return (
      <AppShell title="Profil">
        <p className="text-sm text-gray-500">Connectez-vous pour voir votre profil.</p>
        <Link href="/login?redirect=/profil"><Button>Se connecter</Button></Link>
      </AppShell>
    );
  }

  return (
    <AppShell title="Mon profil">
      {loading ? <p className="text-xs text-gray-400">Chargement...</p> : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-lg font-bold text-gold">
              {avatarInitials || user?.phone?.slice(-2) || user?.email?.slice(0, 2).toUpperCase() || "?"}
            </div>
            <div>
              <div className="text-sm font-semibold">{profile?.full_name || "Sans nom"}</div>
              <div className="text-[10px] text-gray-500">{profile?.phone || profile?.email}</div>
              <Badge variant={profile?.role === "admin" ? "danger" : profile?.role === "agency" ? "info" : "neutral"}>{roleLabel(profile?.role)}</Badge>
            </div>
          </div>

          <div className="rounded-card border border-sand p-3 space-y-2">
            <label className="text-[10px] font-semibold uppercase text-gray-500">Nom complet</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />

            <label className="text-[10px] font-semibold uppercase text-gray-500">Initiales avatar</label>
            <input value={avatarInitials} onChange={(e) => setAvatarInitials(e.target.value.toUpperCase().slice(0, 4))} maxLength={4}
              className="w-full rounded-card border border-sand px-3 py-2 text-xs outline-none focus:border-gold" />

            <Button onClick={handleSave} disabled={saving}>{saving ? "..." : saved ? "✓ Enregistré" : "Enregistrer"}</Button>
          </div>

          <LoginMethods
            phone={profile?.phone}
            email={profile?.email}
            onLinked={(u) => setProfile((p) => (p ? { ...p, phone: u.phone, email: u.email } : p))}
          />

          {profile?.role === "admin" && (
            <Link href="/admin">
              <Button variant="secondary">⚙ Administration</Button>
            </Link>
          )}

          <Button variant="secondary" onClick={logout}>Déconnexion</Button>

          <div className="border-t border-sand pt-4 space-y-2">
            <Link href="/confidentialite" className="block text-[10px] text-gray-500 underline">Politique de confidentialité</Link>
            <button onClick={handleDeleteAccount} className="text-xs font-semibold text-red-600 hover:underline">
              Supprimer mon compte
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
