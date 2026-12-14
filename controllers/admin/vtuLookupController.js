const peyflexClient = require("../VTU/Services/peyFlexClient");

// These exist purely so the admin pricing/availability form can offer a
// real dropdown instead of a free-text "network" field. The equivalent
// lookups already exist for end users (getAvailableNetworks,
// getDataNetworks, getCableProviders, getDiscoProviders) but those sit
// behind `authToken` (a user's Bearer JWT), which the admin panel never
// has - it only carries the `adminToken` cookie. Mirroring the same
// Peyflex calls here, gated by `verifyAdmin` instead, avoids touching the
// user-facing routes at all.

const normalizeList = (list, { valueKey, labelKey } = {}) => {
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    if (typeof item === "string") return { value: item, label: item };
    const value = item[valueKey] ?? item.identifier ?? item.network ?? item.code ?? item.name;
    const label = item[labelKey] ?? item.name ?? item.identifier ?? value;
    return { value: String(value), label: String(label) };
  });
};

const getVtuNetworks = async (req, res) => {
  const { service } = req.query;

  try {
    let networks = [];

    if (service === "airtime") {
      // Confirmed shape: { networks: [{ id: "mtn", name: "MTN" }, ...] }
      const response = await peyflexClient.get("/api/airtime/networks/");
      networks = normalizeList(response.data.networks, { valueKey: "id", labelKey: "name" });
    } else if (service === "data") {
      // Confirmed shape: { networks: [{ name: "...", identifier: "mtn_gifting_data" }, ...] }
      const response = await peyflexClient.get("/api/data/networks/");
      networks = normalizeList(response.data.networks, { valueKey: "identifier", labelKey: "name" });
    } else if (service === "cable") {
      const response = await peyflexClient.get("/api/cable/providers/");
      networks = normalizeList(response.data.providers, { valueKey: "identifier", labelKey: "name" });
    } else if (service === "electricity") {
      // Confirmed shape: { plans: [{ plan_code: "ikeja-electric", plan_name: "Ikeja Electric", ... }] }.
      // Despite the endpoint URL, these items are discos, not price plans —
      // `plan_code` is what buyElectricity's `plan` field actually expects
      // (its own `identifier` field is a fixed "electricity" category marker,
      // confirmed against the live API — see electricityController.js).
      const response = await peyflexClient.get(
        "/api/electricity/plans/?identifier=electricity",
      );
      networks = normalizeList(response.data.plans, { valueKey: "plan_code", labelKey: "plan_name" });
    } else {
      return res.status(400).json({
        success: false,
        message: "service must be one of: airtime, data, cable, electricity",
      });
    }

    return res.status(200).json({ success: true, data: networks });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch networks from the provider",
    });
  }
};

// Plans only make sense for data (bundles) and cable (bouquets) - airtime
// has no plan concept, and the electricity "plans" endpoint above is
// actually the disco list, not per-disco price plans.
const getVtuPlans = async (req, res) => {
  const { service, network } = req.query;

  if (!network) {
    return res.status(400).json({ success: false, message: "network is required" });
  }

  try {
    let plans = [];

    if (service === "data") {
      const response = await peyflexClient.get(`/api/data/plans/?network=${network}`);
      plans = (response.data.plans || []).map((p) => ({
        value: p.plan_code,
        label: `${p.display || p.plan_code} (₦${p.amount})`,
      }));
    } else if (service === "cable") {
      const response = await peyflexClient.get(`/api/cable/plans/${network}/`);
      plans = (response.data.plans || []).map((p) => ({
        value: p.plan_code,
        label: `${p.display || p.plan_code} (₦${p.amount})`,
      }));
    } else {
      return res.status(400).json({
        success: false,
        message: "Plans are only available for service=data or service=cable",
      });
    }

    return res.status(200).json({ success: true, data: plans });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch plans from the provider",
    });
  }
};

module.exports = {
  getVtuNetworks,
  getVtuPlans,
};
