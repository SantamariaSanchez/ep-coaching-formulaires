"use server";

import { getSupabaseAdmin } from "@/lib/supabase";
import { upsertBrevoLead } from "@/lib/brevo";
import type { Answers } from "@/components/Wizard";

// Bornes sur ce qui vient du navigateur : action publique.
function clean(answers: Answers): Answers {
  const out: Answers = {};
  for (const [k, v] of Object.entries(answers ?? {}).slice(0, 40)) {
    if (typeof v === "string" && k.length <= 60 && !k.startsWith("_")) out[k] = v.slice(0, 2000);
  }
  return out;
}

export async function submitPhysiqueForm(answers: Answers) {
  // « tca_screening » n'est jamais gardé, même « non » : l'écran dit que la réponse n'est pas enregistrée.
  const { prenom, nom, telephone, email, tca_screening: _tca, ...rest } = clean(answers);
  void _tca;

  let result: { ok: true } | { ok: false; error: string };
  try {
    const supabase = getSupabaseAdmin();
    const row = {
      first_name: prenom ?? "",
      last_name: nom ?? "",
      phone: telephone ?? "",
      email: email || null,
      answers: rest,
    };
    const { error } = await supabase.from("prequalification_responses").insert({ form_type: "physique", ...row });
    if (error) throw error;
    result = { ok: true as const };
  } catch (err) {
    console.error("submitPhysiqueForm", err);
    result = { ok: false as const, error: "insert_failed" };
  }

  // Indépendant du résultat Supabase ci-dessus : un lead doit atteindre
  // Brevo même si l'insert échoue, et l'inverse ne doit jamais faire
  // basculer l'écran d'erreur (voir Wizard.tsx, réserver l'appel prime
  // toujours sur l'enregistrement des réponses).
  await upsertBrevoLead({
    email: email || null,
    firstName: prenom ?? "",
    lastName: nom ?? "",
    phone: telephone ?? "",
    formType: "physique",
  });

  return result;
}
