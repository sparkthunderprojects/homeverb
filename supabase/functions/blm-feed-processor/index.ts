import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface BlmProperty {
  property_id?: string;
  reference?: string;
  listing_type?: string;
  status?: string;
  price?: number;
  display_price?: string;
  title?: string;
  description?: string;
  address_line_1?: string;
  address_line_2?: string;
  town?: string;
  county?: string;
  postcode?: string;
  latitude?: number;
  longitude?: number;
  property_type?: string;
  bedrooms?: number;
  bathrooms?: number;
  reception_rooms?: number;
  floor_area_sqm?: number;
  plot_size_sqm?: number;
  epc_rating?: string;
  council_tax_band?: string;
  tenure?: string;
  let_type?: string;
  furnished?: string;
  available_from?: string;
  let_fee?: string;
  features?: string[];
  branch_id?: string;
  images?: { url: string; caption?: string; position?: number; image_id?: string }[];
}

interface FeedPayload {
  feed_id?: string;
  agency_id?: string;
  properties: BlmProperty[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const payload: FeedPayload = await req.json();

    if (!payload.properties || !Array.isArray(payload.properties)) {
      return new Response(
        JSON.stringify({ error: "properties array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Determine the agency and feed
    let feedId = payload.feed_id;
    let agencyId = payload.agency_id;

    if (feedId && !agencyId) {
      const { data: feed } = await supabase
        .from("blm_feeds")
        .select("agency_id")
        .eq("id", feedId)
        .maybeSingle();
      if (feed) agencyId = feed.agency_id;
    }

    if (!agencyId) {
      return new Response(
        JSON.stringify({ error: "agency_id or feed_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch existing branches for this agency (to map blm_branch_id → branch uuid)
    const { data: branches } = await supabase
      .from("branches")
      .select("id, blm_branch_id")
      .eq("agency_id", agencyId);

    const branchMap = new Map<string, string>();
    (branches || []).forEach((b) => {
      if (b.blm_branch_id) branchMap.set(b.blm_branch_id, b.id);
    });

    // Fetch existing properties for this agency (for deduplication)
    const { data: existingProps } = await supabase
      .from("properties")
      .select("id, blm_property_id")
      .eq("agency_id", agencyId);

    const existingMap = new Map<string, string>();
    (existingProps || []).forEach((p) => {
      if (p.blm_property_id) existingMap.set(p.blm_property_id, p.id);
    });

    // Fetch existing images for all existing properties
    const existingPropIds = Array.from(existingMap.values());
    let existingImagesMap = new Map<string, string[]>();
    if (existingPropIds.length > 0) {
      const { data: existingImages } = await supabase
        .from("property_images")
        .select("id, property_id, blm_image_id")
        .in("property_id", existingPropIds);
      (existingImages || []).forEach((img) => {
        const key = `${img.property_id}:${img.blm_image_id}`;
        existingImagesMap.set(key, img.id);
      });
    }

    let created = 0;
    let updated = 0;
    let withdrawn = 0;
    let imagesProcessed = 0;
    const errors: string[] = [];

    for (const blmProp of payload.properties) {
      const blmPropertyId = blmProp.property_id;
      if (!blmPropertyId) {
        errors.push("Property missing property_id, skipping");
        continue;
      }

      // Map branch
      const branchId = blmProp.branch_id ? (branchMap.get(blmProp.branch_id) || null) : null;

      // Normalize status
      const status = normalizeStatus(blmProp.status);
      const listingType = blmProp.listing_type === "rent" ? "rent" : "sale";

      const propertyData: Record<string, unknown> = {
        agency_id: agencyId,
        branch_id: branchId,
        blm_property_id: blmPropertyId,
        reference: blmProp.reference || null,
        listing_type: listingType,
        status: status,
        price: blmProp.price ?? null,
        display_price: blmProp.display_price || null,
        title: blmProp.title || null,
        description: blmProp.description || null,
        address_line_1: blmProp.address_line_1 || null,
        address_line_2: blmProp.address_line_2 || null,
        town: blmProp.town || null,
        county: blmProp.county || null,
        postcode: blmProp.postcode || null,
        latitude: blmProp.latitude ?? null,
        longitude: blmProp.longitude ?? null,
        property_type: blmProp.property_type || null,
        bedrooms: blmProp.bedrooms ?? null,
        bathrooms: blmProp.bathrooms ?? null,
        reception_rooms: blmProp.reception_rooms ?? null,
        floor_area_sqm: blmProp.floor_area_sqm ?? null,
        plot_size_sqm: blmProp.plot_size_sqm ?? null,
        epc_rating: blmProp.epc_rating || null,
        council_tax_band: blmProp.council_tax_band || null,
        tenure: blmProp.tenure || null,
        let_type: blmProp.let_type || null,
        furnished: blmProp.furnished || null,
        available_from: blmProp.available_from || null,
        let_fee: blmProp.let_fee || null,
        features: blmProp.features || [],
        last_feed_import_at: new Date().toISOString(),
      };

      // Set withdrawn_at when status changes to withdrawn
      if (status === "withdrawn") {
        propertyData.withdrawn_at = new Date().toISOString();
      } else {
        propertyData.withdrawn_at = null;
      }

      const existingId = existingMap.get(blmPropertyId);

      if (existingId) {
        // UPDATE existing property
        const { error: updateError } = await supabase
          .from("properties")
          .update(propertyData)
          .eq("id", existingId);

        if (updateError) {
          errors.push(`Failed to update ${blmPropertyId}: ${updateError.message}`);
        } else {
          updated++;
        }

        // Process images: delete old, insert new
        if (blmProp.images && blmProp.images.length > 0) {
          await supabase
            .from("property_images")
            .delete()
            .eq("property_id", existingId);

          for (let i = 0; i < blmProp.images.length; i++) {
            const img = blmProp.images[i];
            const { error: imgError } = await supabase
              .from("property_images")
              .insert({
                property_id: existingId,
                url: img.url,
                caption: img.caption || null,
                position: img.position ?? i,
                blm_image_id: img.image_id || null,
                is_primary: i === 0,
              });
            if (!imgError) imagesProcessed++;
          }
        }

        if (status === "withdrawn") withdrawn++;
      } else {
        // INSERT new property
        const { data: newProp, error: insertError } = await supabase
          .from("properties")
          .insert(propertyData)
          .select("id")
          .single();

        if (insertError || !newProp) {
          errors.push(`Failed to insert ${blmPropertyId}: ${insertError?.message}`);
        } else {
          created++;
          existingMap.set(blmPropertyId, newProp.id);
        }

        // Insert images
        if (blmProp.images && blmProp.images.length > 0 && newProp) {
          for (let i = 0; i < blmProp.images.length; i++) {
            const img = blmProp.images[i];
            const { error: imgError } = await supabase
              .from("property_images")
              .insert({
                property_id: newProp.id,
                url: img.url,
                caption: img.caption || null,
                position: img.position ?? i,
                blm_image_id: img.image_id || null,
                is_primary: i === 0,
              });
            if (!imgError) imagesProcessed++;
          }
        }
      }
    }

    // Log the import
    const logStatus = errors.length > 0 && (created > 0 || updated > 0) ? "partial" : errors.length > 0 ? "error" : "success";

    if (feedId) {
      await supabase.from("blm_feed_logs").insert({
        feed_id: feedId,
        status: logStatus,
        message: errors.length > 0 ? errors.slice(0, 5).join("; ") : "Import completed",
        properties_processed: payload.properties.length,
        properties_created: created,
        properties_updated: updated,
        properties_withdrawn: withdrawn,
        images_processed: imagesProcessed,
      });

      // Update feed status and connection state
      const connectionStatus = logStatus === "error" ? "error" : "connected";
      await supabase
        .from("blm_feeds")
        .update({
          last_import_at: new Date().toISOString(),
          last_import_status: logStatus,
          last_import_message: errors.length > 0 ? errors.slice(0, 3).join("; ") : "Success",
          last_property_count: payload.properties.length,
          connection_status: connectionStatus,
          last_connection_attempt_at: new Date().toISOString(),
        })
        .eq("id", feedId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        processed: payload.properties.length,
        created,
        updated,
        withdrawn,
        images_processed: imagesProcessed,
        errors: errors.slice(0, 10),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

function normalizeStatus(status?: string): string {
  if (!status) return "available";
  const s = status.toLowerCase().trim();
  if (s === "available" || s === "for_sale" || s === "to_let") return "available";
  if (s === "under_offer" || s === "under_offer_or_rent") return "under_offer";
  if (s === "sold" || s === "sold_stc") return "sold";
  if (s === "let" || s === "let_stc") return "let";
  if (s === "withdrawn" || s === "off_market") return "withdrawn";
  return "available";
}
