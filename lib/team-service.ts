import { supabase } from "@/lib/supabase";

export interface TeamInput { id?: string; name: string; shortName: string; city: string; primaryColor: string; secondaryColor: string; logoUri?: string; logoMimeType?: string }

async function uploadLogo(teamId: string, uri: string, mimeType = "image/jpeg") {
  const extension = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const path = `${teamId}/logo-${Date.now()}.${extension}`;
  const response = await fetch(uri);
  if (!response.ok) throw new Error("No se pudo leer el logo seleccionado");
  const content = await response.arrayBuffer();
  const { error } = await supabase.storage.from("team-logos").upload(path, content, { contentType: mimeType, upsert: true });
  if (error) throw error;
  return supabase.storage.from("team-logos").getPublicUrl(path).data.publicUrl;
}

export async function saveTeam(input: TeamInput) {
  const values = { name: input.name.trim(), short_name: input.shortName.trim().toUpperCase(), city: input.city.trim() || null, primary_color: input.primaryColor, secondary_color: input.secondaryColor };
  const query = input.id ? supabase.from("teams").update(values).eq("id", input.id) : supabase.from("teams").insert(values);
  const { data, error } = await query.select().single();
  if (error) throw error;
  if (!input.logoUri) return data;
  const logoUrl = await uploadLogo(data.id, input.logoUri, input.logoMimeType);
  const { data: updated, error: updateError } = await supabase.from("teams").update({ logo_url: logoUrl }).eq("id", data.id).select().single();
  if (updateError) throw updateError;
  return updated;
}
