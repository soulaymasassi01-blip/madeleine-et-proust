"use client";
export default function Erreur({ reset }: { error: Error; reset: () => void }) { return <div className="pousse"><div className="page-tete"><h1>La page ne s’est pas affichée</h1><p>Le contenu n’a pas pu être chargé. Réessayez dans un instant.</p><p><button className="btn" onClick={reset}>Réessayer</button></p></div></div>; }
