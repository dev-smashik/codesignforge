"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { featuredIds, featuredProjectCards } from "@/lib/featured-projects";
import { FeaturedProjectCards } from "@/components/ui/featured-project-cards";
import type { OverviewProject } from "@/lib/project-overview";

export function FeaturedProjectPicker({ projects, records, value, onChange }: {
  projects: { id: string; title: string; category: string; hasImage: boolean }[]; records: OverviewProject[]; value: string[] | null; onChange: (ids: string[]) => void;
}) {
  const [preview, setPreview] = useState(false);
  const selected = featuredIds(value);
  const move = (index: number, delta: number) => {
    const next = [...selected];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  };
  return <div className="space-y-4 rounded-xl border border-border p-4">
    <div><h3 className="font-semibold">Featured projects</h3><p className="mt-1 text-sm text-muted-foreground">Select up to three projects. Their published project details appear automatically in this section.</p></div>
    {value == null && <p className="rounded-md bg-muted p-3 text-sm">Legacy cards are currently shown. Selecting a project replaces them after saving.</p>}
    {selected.length > 0 && <ol className="space-y-2">{selected.map((id, index) => <li key={id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
      <span className="min-w-0 flex-1 text-sm font-medium">{projects.find(p => p.id === id)?.title || `Missing project (${id})`}</span>
      <Button type="button" size="icon-sm" variant="outline" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp /></Button>
      <Button type="button" size="icon-sm" variant="outline" aria-label="Move down" disabled={index === selected.length - 1} onClick={() => move(index, 1)}><ArrowDown /></Button>
      <Button type="button" size="icon-sm" variant="ghost" aria-label="Remove featured project" onClick={() => onChange(selected.filter(s => s !== id))}><X /></Button>
    </li>)}</ol>}
    <div className="space-y-2">{projects.map(project => <label key={project.id} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
      <input type="checkbox" className="mt-1 size-4 accent-primary" checked={selected.includes(project.id)} disabled={selected.length >= 3 && !selected.includes(project.id)} onChange={e => onChange(e.target.checked ? [...selected, project.id] : selected.filter(id => id !== project.id))} />
      <span className="min-w-0"><span className="block font-medium">{project.title}</span><span className="text-xs text-muted-foreground">{project.category}{!project.hasImage && " · No cover image"}</span></span>
    </label>)}</div>
    <p className="text-xs text-muted-foreground">{selected.length} of 3 selected</p>
    {selected.length > 0 && <><Button type="button" variant="outline" size="sm" onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview cards"}</Button>
      {preview && <div className="featured-picker-preview"><FeaturedProjectCards cards={featuredProjectCards(selected, records, [])} resultsLabel="Results" action="Explore Now" preview /></div>}</>}
    {value == null && <Button type="button" variant="outline" size="sm" onClick={() => onChange([])}>Use empty selection</Button>}
  </div>;
}
