// Shared validation + normalisation for section content.
// Used by the admin panel for instant feedback and by the server before every write.

const CLOUDINARY_URL = /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/image\/upload\/[^\s]+$/i;
const PUBLIC_ID = /^[A-Za-z0-9][A-Za-z0-9_./-]{0,399}$/;
const ITEM_ID = /^[A-Za-z0-9_-]{1,80}$/;
const LINK = /^(#|\/(?!\/)|https?:\/\/|mailto:|tel:)[^\s]*$/i;

function addError(errors, path, message) {
  errors.push({ path, message });
}

function normalizeImage(value, field, path, errors, options) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    if (field.required !== false) addError(errors, path, `${field.label} is required.`);
    return null;
  }

  const url = typeof value.url === "string" ? value.url.trim() : "";
  if (!url) {
    addError(errors, path, `${field.label}: upload an image first.`);
  } else if (url.length > 1200 || !CLOUDINARY_URL.test(url)) {
    addError(errors, path, `${field.label}: image must be a Cloudinary URL.`);
  } else if (options.cloudName && !url.startsWith(`https://res.cloudinary.com/${options.cloudName}/`)) {
    addError(errors, path, `${field.label}: image belongs to a different Cloudinary account.`);
  }

  const publicId = typeof value.publicId === "string" ? value.publicId.trim() : "";
  if (!publicId || !PUBLIC_ID.test(publicId)) {
    addError(errors, path, `${field.label}: missing Cloudinary public ID. Re-upload the image.`);
  }

  const width = Number(value.width);
  const height = Number(value.height);
  if (value.width != null && (!Number.isInteger(width) || width <= 0 || width > 30000)) {
    addError(errors, path, `${field.label}: invalid image width.`);
  }
  if (value.height != null && (!Number.isInteger(height) || height <= 0 || height > 30000)) {
    addError(errors, path, `${field.label}: invalid image height.`);
  }

  const alt = typeof value.alt === "string" ? value.alt.trim() : "";
  if (alt.length > 250) addError(errors, path, `${field.label}: alt text must be 250 characters or fewer.`);

  return { url, publicId, width: width || 0, height: height || 0, alt };
}

function normalizeField(field, value, path, errors, options) {
  switch (field.type) {
    case "image":
      return normalizeImage(value, field, path, errors, options);

    case "select": {
      const allowed = (field.options || []).map((option) => option.value);
      if (typeof value !== "string" || !allowed.includes(value)) {
        addError(errors, path, `${field.label}: choose one of the available options.`);
        return allowed[0] ?? "";
      }
      return value;
    }

    case "link": {
      const text = typeof value === "string" ? value.trim() : "";
      if (!text) {
        if (field.required !== false) addError(errors, path, `${field.label} is required.`);
      } else if (text.length > (field.maxLength || 300)) {
        addError(errors, path, `${field.label} is too long.`);
      } else if (!LINK.test(text)) {
        addError(errors, path, `${field.label}: use #section, /page, https://…, mailto:… or tel:…`);
      }
      return text;
    }

    case "text":
    case "textarea": {
      const text = typeof value === "string" ? value.trim() : "";
      if (!text && field.required !== false) addError(errors, path, `${field.label} is required.`);
      if (text.length > (field.maxLength || (field.type === "textarea" ? 400 : 160))) {
        addError(errors, path, `${field.label} must be ${field.maxLength || (field.type === "textarea" ? 400 : 160)} characters or fewer.`);
      }
      return text;
    }

    case "list": {
      if (!Array.isArray(value)) {
        addError(errors, path, `${field.label} must be a list.`);
        return [];
      }
      if (value.length < (field.min ?? 0)) {
        addError(errors, path, `${field.label}: add at least ${field.min} item${field.min === 1 ? "" : "s"}.`);
      }
      if (value.length > (field.max ?? 50)) {
        addError(errors, path, `${field.label}: keep at most ${field.max} items.`);
      }

      const seenIds = new Set();
      return value.slice(0, field.max ?? 50).map((rawItem, index) => {
        const item = rawItem && typeof rawItem === "object" && !Array.isArray(rawItem) ? rawItem : {};
        const itemPath = `${path}[${index}]`;
        const id = typeof item.id === "string" ? item.id.trim() : "";
        if (!id || !ITEM_ID.test(id)) {
          addError(errors, itemPath, `${field.itemLabel || "Item"} ${index + 1}: missing valid id.`);
        } else if (seenIds.has(id)) {
          addError(errors, itemPath, `${field.itemLabel || "Item"} ${index + 1}: duplicate id.`);
        } else {
          seenIds.add(id);
        }
        const normalized = { id };
        for (const child of field.fields || []) {
          normalized[child.name] = normalizeField(child, item[child.name], `${itemPath}.${child.name}`, errors, options);
        }
        return normalized;
      });
    }

    default:
      return value;
  }
}

/**
 * Validate a section's content and return a clean copy containing only known fields.
 * @returns {{ok: boolean, errors: {path: string, message: string}[], value: Record<string, any>}}
 */
export function validateSectionContent(section, content, options = {}) {
  const errors = [];
  if (!section) {
    return { ok: false, errors: [{ path: "", message: "Unknown section." }], value: {} };
  }
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    return { ok: false, errors: [{ path: "", message: "Content must be an object." }], value: {} };
  }

  const normalized = {};
  for (const field of section.fields) {
    normalized[field.name] = normalizeField(field, content[field.name], field.name, errors, options);
  }
  return { ok: errors.length === 0, errors, value: normalized };
}

export function errorMessage(errors) {
  if (!errors?.length) return "";
  const first = errors[0];
  return first.path ? `${first.path}: ${first.message}` : first.message;
}
