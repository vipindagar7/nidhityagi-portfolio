import { Contact } from "@/components/contact"
import { Hero } from "@/components/hero"
import { Journey } from "@/components/journey"
import { LpLab } from "@/components/lp-lab"
import { Papers } from "@/components/papers"
import { SiteHeader } from "@/components/site-header"
import { Teaching } from "@/components/teaching"
import { Notes } from "@/components/updates"
import { journey, notes, papers, programmes, site, training } from "@/content/site"
import { renderTex } from "@/lib/tex"

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Teaching
          programmes={programmes.map((p) => ({ ...p, equationHtml: renderTex(`$$${p.idea.equation}$$`) }))}
        />
        <LpLab />
        {papers.length > 0 && (
          <Papers
            me={site.name}
            papers={papers.map((p) => ({
              ...p,
              titleHtml: renderTex(p.title),
              abstractHtml: renderTex(p.abstract),
            }))}
          />
        )}
        <Journey milestones={journey} training={training} />
        <Notes
          name={site.name}
          photo={site.photo}
          notes={notes.map((n) => ({ ...n, bodyHtml: n.body ? renderTex(n.body) : undefined }))}
        />
      </main>
      <Contact />
    </>
  )
}
