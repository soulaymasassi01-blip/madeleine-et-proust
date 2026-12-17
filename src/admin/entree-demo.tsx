"use client";
export function EntreeDemo({ entrer }: { entrer?: (r: "admin" | "editor") => void }) {
  const b = (r: "admin" | "editor") => (entrer ? { type: "button" as const, onClick: () => entrer(r) } : { name: "role", value: r });
  return <><p className="mb-5">Aucun identifiant n’est nécessaire. Choisissez le point de vue à découvrir. Tous les changements restent dans cette démonstration.</p><div className="grid gap-2"><button className="b p" {...b("admin")}>Entrer comme administrateur</button><button className="b" {...b("editor")}>Entrer comme éditeur</button></div></>;
}
