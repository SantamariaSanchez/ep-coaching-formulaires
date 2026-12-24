import type { Metadata } from "next";
import { AUDIT_STRATEGIQUE_URL } from "@/lib/booking";
import Wizard, { type Question } from "@/components/Wizard";
import { submitPhysiqueForm } from "./actions";

export const metadata: Metadata = {
  title: "Réserve ton audit · EP Coaching",
  description: "Quelques questions, puis tu choisis ton créneau : 30 minutes en visio avec Emmanuel, sans frais.",
};

// 24/12/2026 : 6 écrans au lieu de 15. Le budget, la motivation et le « pourquoi
// nous » se parlent en vrai pendant l'audit. Les identifiants et les valeurs ne
// changent pas : l'appli les lit (lib/prequal-inbox.ts, ep-coaching-app).
const questions: Question[] = [
  {
    type: "choice",
    id: "objectif",
    label: "Tu veux quoi, en priorité ?",
    options: [
      { value: "perte_de_gras", label: "Perdre du gras" },
      { value: "prise_de_muscle", label: "Prendre des formes" },
      { value: "recomposition", label: "Les 2 en même temps" },
    ],
  },
  {
    type: "choice",
    id: "blocage",
    label: "Qu'est-ce qui te bloque le plus ?",
    options: [
      { value: "quoi_manger", label: "Je sais pas quoi manger, ni combien" },
      { value: "craquages_soir", label: "Je craque le soir ou le week-end" },
      { value: "culpabilite_ecart", label: "Après un écart, je lâche tout" },
      { value: "regularite", label: "Je tiens jamais plus de quelques semaines" },
      { value: "resultats", label: "Je fais des efforts et je vois rien bouger" },
      { value: "peur_salle", label: "J'ose pas aller à la salle" },
    ],
  },
  {
    type: "choice",
    id: "niveau",
    label: "Tu en es où avec la muscu ?",
    options: [
      { value: "debutant", label: "J'ai jamais commencé" },
      { value: "moins_1_an", label: "Moins d'un an" },
      { value: "1_a_3_ans", label: "1 à 3 ans" },
      { value: "plus_3_ans", label: "Plus de 3 ans" },
    ],
  },
  {
    type: "textarea",
    id: "pourquoi",
    label: "Pourquoi c'est important pour toi, maintenant ?",
    placeholder: "Avec tes mots, comme à une copine",
  },
  {
    // Trouble du comportement alimentaire : le parcours s'arrête et oriente vers
    // un médecin. Rien n'est enregistré (voir Wizard, exitOn).
    type: "choice",
    id: "tca_screening",
    label: "As-tu, ou as-tu eu, un trouble alimentaire diagnostiqué ou un suivi pour ta relation à la nourriture ?",
    helper: "Je pose la question à tout le monde. Ta réponse n'est pas enregistrée.",
    options: [
      { value: "non", label: "Non" },
      { value: "oui", label: "Oui" },
    ],
    exitOn: ["oui"],
    exitScreen: {
      title: "Merci de me l'avoir dit",
      body: "Avec un trouble alimentaire, un plan pour perdre du gras peut faire plus de mal que de bien. Tu mérites d'être suivie par quelqu'un dont c'est le métier, et c'est pas le mien.",
    },
  },
  { type: "contact", id: "contact", label: "On se parle quand ?", helper: "Dernière étape, puis tu choisis ton créneau. Ton numéro sert seulement si l'appel coupe." },
];

export default function PrequalificationPage() {
  return (
    <Wizard
      intro={{
        title: "On regarde où t'en\u00a0es, tous les deux",
        body: "Moi c'est Emmanuel. Réponds à 6 questions pour que je prépare notre appel, et tu choisis ton créneau juste après.",
      }}
      questions={questions}
      onSubmit={submitPhysiqueForm}
      successTitle="C'est noté, choisis ton créneau"
      successBody="On regarde ta situation et ce qui te bloque, et tu repars avec ton plan, que tu continues avec moi ou pas."
      calendlyUrl={AUDIT_STRATEGIQUE_URL}
      campaignTag="physique"
    />
  );
}
