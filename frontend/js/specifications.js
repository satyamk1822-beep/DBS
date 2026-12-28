(function initializeSpecifications(global) {
  const labels = {
    batteryType: "Battery Type",
    batteryRange: "Range",
    productName: "Product Name",
    sapCode: "SAP Code",
    capacityAh: "Capacity",
    voltageV: "Volt",
    technology: "Technology",
    dimensions: "Dimensions",
    weightKg: "Weight",
    chargingTimeHours: "Charging Time",
    freeWarrantyMonths: "Free Warranty",
    proRataWarrantyMonths: "Pro-rata Warranty",
    totalWarrantyMonths: "Total Warranty",
    batteryModel: "Battery Model",
    terminalType: "Terminal Type",
    maintenanceType: "Maintenance Type",
    recommendedApplications: "Recommended Applications",
    compatibleInverterTypes: "Compatible Inverter Types",
    manufacturer: "Manufacturer",
    inverterType: "Inverter Type",
    ratedCapacityVa: "Rated Capacity",
    outputVoltageV: "Output Voltage",
    inputVoltageV: "Input Voltage",
    batteryCompatibility: "Battery Compatibility",
    chargingCurrentA: "Charging Current",
    protectionFeatures: "Protection Features",
    outputFrequency: "Output Frequency",
    efficiency: "Efficiency",
    numberBatteryConnections: "Number of Battery Connections",
    solarCompatibility: "Solar Compatibility",
    displayType: "Display Type",
    coolingSystem: "Cooling System",
    panelType: "Panel Type",
    ratedPowerW: "Rated Power",
    currentA: "Current",
    productWarrantyYears: "Product Warranty",
    performanceWarrantyYears: "Performance Warranty",
    cellType: "Cell Type",
    numberCells: "Number of Cells",
    openCircuitVoltageVoc: "Open Circuit Voltage (Voc)",
    shortCircuitCurrentIsc: "Short Circuit Current (Isc)",
    maximumPowerVoltageVmp: "Maximum Power Voltage (Vmp)",
    maximumPowerCurrentImp: "Maximum Power Current (Imp)",
    maximumSystemVoltage: "Maximum System Voltage",
    temperatureCoefficient: "Temperature Coefficient",
    connectorType: "Connector Type"
  };

  const categories = {
    Battery: [
      {
        name: "batteryType",
        label: labels.batteryType,
        type: "select",
        options: [
          "Tall Tubular",
          "Short Tubular",
          "Flat Plate",
          "Lithium-ion",
          "Other",
          "Automotive",
          "Solar Battery",
          "UPS Battery",
          "Bike Battery",
          "Inverter Battery",
          "Lithium Battery"
        ],
        required: true
      },
      { name: "capacityAh", label: labels.capacityAh, type: "number", unit: "Ah", required: true },
      { name: "voltageV", label: labels.voltageV, type: "number", unit: "V", required: true },
      { name: "batteryRange", label: labels.batteryRange, type: "text", automotiveConditional: true },
      { name: "productName", label: labels.productName, type: "text", automotiveConditional: true },
      { name: "sapCode", label: labels.sapCode, type: "text", automotiveConditional: true },
      { name: "technology", label: labels.technology, type: "select", options: ["Lead Acid", "Lithium-ion", "Other"], required: true },
      { name: "dimensions", label: labels.dimensions, type: "dimensions" },
      { name: "weightKg", label: labels.weightKg, type: "number", unit: "kg" },
      { name: "chargingTimeHours", label: labels.chargingTimeHours, type: "number", unit: "Hours" },
      { name: "freeWarrantyMonths", label: labels.freeWarrantyMonths, type: "number", unit: "Months" },
      { name: "proRataWarrantyMonths", label: labels.proRataWarrantyMonths, type: "number", unit: "Months" },
      { name: "totalWarrantyMonths", label: labels.totalWarrantyMonths, type: "number", unit: "Months", readonly: true },
      { name: "batteryModel", label: labels.batteryModel, type: "text" },
      { name: "terminalType", label: labels.terminalType, type: "text" },
      { name: "maintenanceType", label: labels.maintenanceType, type: "text" },
      { name: "recommendedApplications", label: labels.recommendedApplications, type: "textarea" },
      { name: "compatibleInverterTypes", label: labels.compatibleInverterTypes, type: "text" },
      { name: "manufacturer", label: labels.manufacturer, type: "text" }
    ],
    Inverter: [
      { name: "inverterType", label: labels.inverterType, type: "select", options: ["Pure Sine Wave", "Modified Sine Wave", "Square Wave", "Hybrid Inverter"], required: true },
      { name: "ratedCapacityVa", label: labels.ratedCapacityVa, type: "number", unit: "VA", required: true },
      { name: "outputVoltageV", label: labels.outputVoltageV, type: "number", unit: "V", required: true },
      { name: "inputVoltageV", label: labels.inputVoltageV, type: "number", unit: "V", required: true },
      { name: "batteryCompatibility", label: labels.batteryCompatibility, type: "select", options: ["12V", "24V", "48V", "Other"], required: true },
      { name: "chargingCurrentA", label: labels.chargingCurrentA, type: "number", unit: "A" },
      { name: "protectionFeatures", label: labels.protectionFeatures, type: "checkboxes", options: ["Overload Protection", "Short Circuit Protection", "Over Temperature Protection", "Low Battery Protection", "Overcharge Protection"] },
      { name: "outputFrequency", label: labels.outputFrequency, type: "text" },
      { name: "efficiency", label: labels.efficiency, type: "number", unit: "%" },
      { name: "numberBatteryConnections", label: labels.numberBatteryConnections, type: "number" },
      { name: "solarCompatibility", label: labels.solarCompatibility, type: "text" },
      { name: "displayType", label: labels.displayType, type: "text" },
      { name: "coolingSystem", label: labels.coolingSystem, type: "text" },
      { name: "dimensions", label: labels.dimensions, type: "dimensions" },
      { name: "weightKg", label: labels.weightKg, type: "number", unit: "kg" }
    ],
    Solar: [
      { name: "panelType", label: labels.panelType, type: "select", options: ["Mono PERC", "TOPCon", "Polycrystalline", "Other"], required: true },
      { name: "ratedPowerW", label: labels.ratedPowerW, type: "number", unit: "W", required: true },
      { name: "voltageV", label: labels.voltageV, type: "number", unit: "V", required: true },
      { name: "currentA", label: labels.currentA, type: "number", unit: "A", required: true },
      { name: "efficiency", label: labels.efficiency, type: "number", unit: "%" },
      { name: "dimensions", label: labels.dimensions, type: "dimensions" },
      { name: "productWarrantyYears", label: labels.productWarrantyYears, type: "number", unit: "Years" },
      { name: "performanceWarrantyYears", label: labels.performanceWarrantyYears, type: "number", unit: "Years" },
      { name: "cellType", label: labels.cellType, type: "text", solarConditional: true },
      { name: "numberCells", label: labels.numberCells, type: "number", solarConditional: true },
      { name: "openCircuitVoltageVoc", label: labels.openCircuitVoltageVoc, type: "number", unit: "V" },
      { name: "shortCircuitCurrentIsc", label: labels.shortCircuitCurrentIsc, type: "number", unit: "A" },
      { name: "maximumPowerVoltageVmp", label: labels.maximumPowerVoltageVmp, type: "number", unit: "V" },
      { name: "maximumPowerCurrentImp", label: labels.maximumPowerCurrentImp, type: "number", unit: "A" },
      { name: "maximumSystemVoltage", label: labels.maximumSystemVoltage, type: "number", unit: "V" },
      { name: "temperatureCoefficient", label: labels.temperatureCoefficient, type: "text" },
      { name: "weightKg", label: labels.weightKg, type: "number", unit: "kg" },
      { name: "connectorType", label: labels.connectorType, type: "text" }
    ]
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    })[character]);
  }

  function inputMarkup(field, value) {
    const safeValue = value == null ? "" : value;
    const required = field.required ? " required" : "";
    const readonly = field.readonly ? " readonly" : "";
    const unit = field.unit ? `<span class="spec-unit">${escapeHtml(field.unit)}</span>` : "";
    if (field.type === "select") {
      const options = field.options.slice();
      if (safeValue && !options.includes(String(safeValue))) options.push(String(safeValue));
      return `<select name="spec_${field.name}" data-spec-field="${field.name}"${required}>${options.map((option) =>
        `<option value="${escapeHtml(option)}"${String(safeValue) === option ? " selected" : ""}>${escapeHtml(option)}</option>`).join("")}</select>`;
    }
    if (field.type === "textarea") {
      return `<textarea name="spec_${field.name}" data-spec-field="${field.name}" rows="3"${required}>${escapeHtml(safeValue)}</textarea>`;
    }
    if (field.type === "checkboxes") {
      const selected = Array.isArray(safeValue) ? safeValue : [];
      return `<div class="spec-checkboxes">${field.options.map((option) =>
        `<label><input type="checkbox" name="spec_${field.name}" data-spec-field="${field.name}" value="${escapeHtml(option)}"${selected.includes(option) ? " checked" : ""}> ${escapeHtml(option)}</label>`).join("")}</div>`;
    }
    return `<div class="spec-input-wrap"><input type="${field.type}" name="spec_${field.name}" data-spec-field="${field.name}" value="${escapeHtml(safeValue)}"${required}${readonly}>${unit}</div>`;
  }

  function render(category, values) {
    values = values || {};
    const fields = categories[category] || [];
    if (!fields.length) return '<p class="spec-empty">Select a category to display specification fields.</p>';
    return fields.map((field) => {
      if (field.type === "dimensions") {
        const dimensions = values.dimensions || {};
        return `<label class="spec-field spec-dimensions" data-spec-dimension><strong>${escapeHtml(field.label)} (mm)</strong><div class="spec-dimension-grid">
          <input type="number" name="spec_dimensions_length" data-spec-field="dimensions.length" placeholder="Length" value="${escapeHtml(dimensions.length || "")}">
          <input type="number" name="spec_dimensions_width" data-spec-field="dimensions.width" placeholder="Width" value="${escapeHtml(dimensions.width || "")}">
          <input type="number" name="spec_dimensions_height" data-spec-field="dimensions.height" placeholder="Height" value="${escapeHtml(dimensions.height || "")}">
        </div></label>`;
      }
      return `<label class="spec-field${field.solarConditional ? " solar-conditional" : ""}${field.automotiveConditional ? " automotive-conditional" : ""}" data-spec-field-wrapper="${field.name}">
        <strong>${escapeHtml(field.label)}</strong>${inputMarkup(field, values[field.name])}
      </label>`;
    }).join("");
  }

  function collect(form) {
    const values = {};
    form.querySelectorAll("[data-spec-field]").forEach((field) => {
      if (field.disabled) return;
      if (field.type === "checkbox") {
        if (!field.checked) return;
        const name = field.dataset.specField;
        if (!Array.isArray(values[name])) values[name] = [];
        values[name].push(field.value);
        return;
      }
      const name = field.dataset.specField;
      const value = field.value.trim();
      if (!value) return;
      if (name.includes(".")) {
        const [parent, child] = name.split(".");
        values[parent] = values[parent] || {};
        values[parent][child] = value;
      } else if (field.type === "number") {
        values[name] = Number(value);
      } else {
        values[name] = value;
      }
    });
    return values;
  }

  function displayRows(product) {
    const values = product.categorySpecifications || {};
    const fields = categories[product.category] || [];
    return fields.filter((field) => {
      if (field.type === "dimensions") return values.dimensions && Object.keys(values.dimensions).length;
      return values[field.name] !== undefined && values[field.name] !== "";
    }).map((field) => {
      let value = values[field.name];
      if (field.type === "dimensions") {
        value = ["length", "width", "height"].map((part) => values.dimensions[part] ? `${values.dimensions[part]} mm` : "").filter(Boolean).join(" × ");
      } else if (Array.isArray(value)) {
        value = value.join(", ");
      } else if (field.unit) {
        value = `${value} ${field.unit}`;
      }
      return `<div><dt>${escapeHtml(field.label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
    }).join("");
  }

  global.DBS_SPECIFICATIONS = { labels, categories, render, collect, displayRows };
})(window);
