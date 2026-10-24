"use client";

import { useState, type FormEvent } from "react";
import { Camera, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import type { GalleryCategory, GalleryImage } from "@/types";
import { usePortal } from "@/hooks/use-portal";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/public-site-chrome";

const categories: GalleryCategory[] = ["Training", "Graduation", "Industry engagement", "Meetings", "Community", "Other"];
const inputClass = "mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-ink outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-blue-100";

export function GalleryPage({ management = false }: { management?: boolean }) {
  const { galleryImages, addGalleryImage, updateGalleryImage, removeGalleryImage, notify } = usePortal();
  const [editing, setEditing] = useState<GalleryImage | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryImage | null>(null);
  const [saving, setSaving] = useState(false);
  const MainContent = management ? "div" : "main";

  const submitImage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    const caption = String(data.get("caption") ?? "").trim();
    const altText = String(data.get("altText") ?? "").trim();
    const category = String(data.get("category")) as GalleryCategory;
    const date = String(data.get("date") ?? "");
    try {
      if (editing) {
        updateGalleryImage(editing.id, { title, caption, altText, category, date });
      } else {
        const file = data.get("image");
        if (!(file instanceof File) || file.size === 0) {
          notify("Choose a photo", "Select an image file to add to this browser's gallery.");
          return;
        }
        if (!file.type.startsWith("image/") || file.size > 400_000) {
          notify("Choose a supported image under 400 KB", "Images are stored in this browser. Reduce the file size and try again.");
          return;
        }
        const imageDataUrl = await fileToDataUrl(file);
        const added = addGalleryImage({ title, caption, altText, category, date, imageDataUrl });
        if (!added) return;
      }
      setDialogOpen(false);
      setEditing(null);
    } catch (error) {
      console.error("Could not save the selected gallery image.", error);
      notify("Image could not be saved", "Try selecting the image again.");
    } finally {
      setSaving(false);
    }
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditing(null);
  };

  return <div className={`min-h-screen bg-[#f7f9fd] text-ink ${management ? "rounded-2xl" : ""}`}>
    {!management && <PublicSiteHeader />}
    <MainContent>
      <section className="border-b border-slate-200 bg-white">
        <div className={management ? "px-4 py-6 sm:px-6" : "mx-auto max-w-7xl px-4 py-12 sm:px-7 sm:py-16 lg:px-10"}>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-brand">Media · GNAG Zone 5</p>
          <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-3xl"><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{management ? "Manage the gallery" : "Association gallery"}</h1><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">{management ? "Add association photographs with clear captions and accessible descriptions. Items are stored in this browser and shown on the public gallery." : "Photographs and moments shared by the association. Published images are displayed with captions and descriptions."}</p></div>
            {management && <Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus size={15} /> Add photo</Button>}
          </div>
          {management && <p className="mt-4 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Workspace preview only: files are stored in this browser, not uploaded to an association server. Do not publish photos without permission.</p>}
        </div>
      </section>
      <div className={management ? "px-4 py-5 sm:px-6" : "mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10 lg:px-10"}>
        {galleryImages.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{galleryImages.map((image) => <article key={image.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img src={image.imageDataUrl} alt={image.altText} className="aspect-[4/3] w-full bg-slate-100 object-cover" />
          <div className="p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-brand">{image.category}</span><time className="text-[10px] text-slate-400" dateTime={image.date}>{formatDate(image.date)}</time></div><h2 className="mt-3 text-sm font-semibold">{image.title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{image.caption}</p>
            {management && <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3"><Button variant="quiet" onClick={() => { setEditing(image); setDialogOpen(true); }}><Pencil size={14} />Edit details</Button><Button variant="quiet" onClick={() => setDeleteTarget(image)}><Trash2 size={14} />Remove</Button></div>}
          </div>
        </article>)}</div> : <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-brand"><Camera size={22} /></span><h2 className="mt-4 text-base font-semibold">Association photos are being curated</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">{management ? "Add verified association photos here. They will appear on the public gallery in this browser only." : "There are no verified photographs available for publication yet. We will share event and community images here once they are approved."}</p>{management && <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="mt-5"><ImagePlus size={15} /> Add the first photo</Button>}</section>}
      </div>
    </MainContent>
    {!management && <PublicSiteFooter />}
    {management && dialogOpen && <Dialog title={editing ? "Edit photo details" : "Add a gallery photo"} description={editing ? "Update the public caption and accessible description." : "Choose a permission-cleared image under 900 KB. The image stays in this browser."} onClose={closeDialog}>
      <form onSubmit={submitImage} className="mt-5 space-y-3">
        {!editing && <Field label="Photo file"><input required type="file" name="image" accept="image/*" className={`${inputClass} h-auto py-2 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-brand`} /><span className="mt-1 block text-[10px] font-normal text-slate-500">Images only · maximum 400 KB per photo · total browser gallery storage is limited.</span></Field>}
        <Field label="Title"><input required maxLength={100} autoFocus name="title" defaultValue={editing?.title} placeholder="e.g. Skills workshop" className={inputClass} /></Field>
        <Field label="Caption"><textarea required maxLength={400} name="caption" defaultValue={editing?.caption} rows={3} placeholder="Describe the event or moment shown." className={`${inputClass} h-auto py-3`} /></Field>
        <Field label="Image description (for screen readers)"><input required maxLength={180} name="altText" defaultValue={editing?.altText} placeholder="Briefly describe what is visible." className={inputClass} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Category"><select required name="category" defaultValue={editing?.category ?? "Other"} className={inputClass}>{categories.map((category) => <option key={category}>{category}</option>)}</select></Field><Field label="Date"><input required type="date" name="date" defaultValue={editing?.date ?? new Date().toISOString().slice(0, 10)} className={inputClass} /></Field></div>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="secondary" onClick={closeDialog}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save details" : "Add photo"}</Button></div>
      </form>
    </Dialog>}
    {management && deleteTarget && <Dialog title="Remove this photo?" description={`“${deleteTarget.title}” will be removed from this browser's gallery.`} onClose={() => setDeleteTarget(null)}><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button onClick={() => { removeGalleryImage(deleteTarget.id); setDeleteTarget(null); }}>Remove photo</Button></div></Dialog>}
  </div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-slate-700">{label}{children}</label>;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Selected image could not be read."));
    reader.onerror = () => reject(reader.error ?? new Error("Selected image could not be read."));
    reader.readAsDataURL(file);
  });
}
