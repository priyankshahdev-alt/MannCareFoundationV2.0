import { useId, useRef, useState } from "react";
import CloudImage from "../components/CloudImage";
import { adminApi } from "./api";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const ACCEPT = ALLOWED_TYPES.join(",");

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function validateFile(file) {
  if (!file) return "Choose an image file.";
  const type = String(file.type || "").toLowerCase();
  if (type && !ALLOWED_TYPES.includes(type)) {
    return "Use a JPG, PNG, WebP, GIF or AVIF image.";
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return "Image is too large. Use a file under 12 MB.";
  }
  if (!file.size) return "That file is empty.";
  return "";
}

export function ImageField({ field, value, onChange, onUploadingChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  async function uploadFile(file) {
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setBusy(true);
    onUploadingChange?.(1);
    try {
      const { asset } = await adminApi.upload(file);
      onChange({ ...asset, alt: value?.alt || "" });
    } catch (uploadError) {
      setError(uploadError.message || "Upload failed. Please try again.");
    } finally {
      setBusy(false);
      onUploadingChange?.(-1);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onPick(event) {
    const file = event.target.files?.[0];
    if (file) uploadFile(file);
  }

  function onDrop(event) {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) uploadFile(file);
  }

  const hasImage = Boolean(value?.url);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label className="text-[13px] font-semibold text-admin-ink">
          {field.label}
          {field.required !== false && <span className="ml-1 text-pink-brand">*</span>}
        </label>
        {hasImage && value.width > 0 && (
          <span className="text-[11px] font-medium text-admin-muted tabular-nums">
            {value.width} × {value.height}
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={onPick}
        aria-label={`Upload ${field.label}`}
      />

      {hasImage ? (
        <div
          className={`relative overflow-hidden rounded-xl border-2 bg-admin-sand transition-colors ${
            dragOver ? "border-pink-brand" : "border-admin-line"
          }`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <div className="flex h-44 w-full items-center justify-center bg-[#f1ece7]">
            <CloudImage
              key={value.publicId}
              asset={value}
              alt={value.alt || field.label}
              sizes="520px"
              className="max-h-full max-w-full object-contain"
            />
          </div>
          {busy && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-admin-ink/60 text-xs font-semibold text-white">
              <i className="fas fa-circle-notch fa-spin text-lg" aria-hidden="true"></i>
              Uploading to Cloudinary…
            </div>
          )}
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-admin-ink shadow-sm ring-1 ring-black/5 hover:bg-white disabled:opacity-60 transition"
            >
              <i className="fas fa-arrow-up-from-bracket" aria-hidden="true"></i>
              Replace
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          disabled={busy}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
            dragOver
              ? "border-pink-brand bg-pink-pale/60"
              : "border-admin-line bg-admin-bg/60 hover:border-pink-mid hover:bg-pink-pale/30"
          }`}
        >
          {busy ? (
            <>
              <i className="fas fa-circle-notch fa-spin text-xl text-pink-brand" aria-hidden="true"></i>
              <span className="text-xs font-semibold text-admin-muted">Uploading to Cloudinary…</span>
            </>
          ) : (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-pink-brand shadow-sm">
                <i className="fas fa-arrow-up-from-bracket" aria-hidden="true"></i>
              </span>
              <span className="text-[13px] font-semibold text-admin-ink">Click or drop an image here</span>
              <span className="text-[11px] text-admin-muted">JPG, PNG, WebP, GIF or AVIF · up to 12 MB</span>
            </>
          )}
        </button>
      )}

      {(field.help || field.recommended) && (
        <p className="text-[11.5px] leading-relaxed text-admin-muted">
          {field.recommended && <span className="font-semibold text-admin-ink/70">{field.recommended}.</span>}{" "}
          {field.help}
        </p>
      )}

      {field.showAlt && hasImage && (
        <div className="space-y-1.5 pt-1">
          <label className="block text-[12px] font-semibold text-admin-ink" htmlFor={`alt-${field.name}-${value.publicId}`}>
            {field.altLabel || "Image description (alt text)"}
          </label>
          <input
            id={`alt-${field.name}-${value.publicId}`}
            type="text"
            value={value.alt || ""}
            onChange={(event) => onChange({ ...value, alt: event.target.value })}
            maxLength={250}
            placeholder="Describe the image for screen readers"
            className="w-full rounded-lg border border-admin-line bg-white px-3 py-2 text-[13px] text-admin-ink placeholder:text-admin-muted/70 focus:border-pink-brand focus:outline-none focus:ring-2 focus:ring-pink-light"
          />
        </div>
      )}

      {error && (
        <p className="flex items-start gap-1.5 text-[12px] font-medium text-red-600" role="alert">
          <i className="fas fa-circle-exclamation mt-0.5" aria-hidden="true"></i>
          {error}
        </p>
      )}
    </div>
  );
}

function TextField({ field, value, onChange }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-admin-ink">
          {field.label}
          {field.required !== false && <span className="ml-1 text-pink-brand">*</span>}
        </label>
        {field.maxLength && (
          <span className="text-[11px] tabular-nums text-admin-muted">
            {(value || "").length}/{field.maxLength}
          </span>
        )}
      </div>
      <input
        id={id}
        type="text"
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={field.maxLength}
        placeholder={field.placeholder || ""}
        className="w-full rounded-lg border border-admin-line bg-white px-3 py-2.5 text-[13.5px] text-admin-ink placeholder:text-admin-muted/60 focus:border-pink-brand focus:outline-none focus:ring-2 focus:ring-pink-light"
      />
      {field.help && <p className="text-[11.5px] leading-relaxed text-admin-muted">{field.help}</p>}
    </div>
  );
}

function TextareaField({ field, value, onChange }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-admin-ink">
          {field.label}
          {field.required !== false && <span className="ml-1 text-pink-brand">*</span>}
        </label>
        {field.maxLength && (
          <span className="text-[11px] tabular-nums text-admin-muted">
            {(value || "").length}/{field.maxLength}
          </span>
        )}
      </div>
      <textarea
        id={id}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={field.maxLength}
        rows={field.rows || 3}
        placeholder={field.placeholder || ""}
        className="w-full resize-y rounded-lg border border-admin-line bg-white px-3 py-2.5 text-[13.5px] leading-relaxed text-admin-ink placeholder:text-admin-muted/60 focus:border-pink-brand focus:outline-none focus:ring-2 focus:ring-pink-light"
      />
      {field.help && <p className="text-[11.5px] leading-relaxed text-admin-muted">{field.help}</p>}
    </div>
  );
}

function SelectField({ field, value, onChange }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-admin-ink">
        {field.label}
        {field.required !== false && <span className="ml-1 text-pink-brand">*</span>}
      </label>
      <select
        id={id}
        value={value || field.options?.[0]?.value || ""}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-admin-line bg-white px-3 py-2.5 text-[13.5px] text-admin-ink focus:border-pink-brand focus:outline-none focus:ring-2 focus:ring-pink-light"
      >
        {(field.options || []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {field.help && <p className="text-[11.5px] leading-relaxed text-admin-muted">{field.help}</p>}
    </div>
  );
}

function createEmptyItem(field) {
  const item = { id: newId() };
  for (const child of field.fields || []) {
    if (child.type === "image") item[child.name] = null;
    else if (child.type === "select") item[child.name] = child.options?.[0]?.value || "";
    else if (child.type === "list") item[child.name] = [];
    else item[child.name] = "";
  }
  return item;
}

function ListEditor({ field, value, onChange, onUploadingChange, depth = 0 }) {
  const items = Array.isArray(value) ? value : [];
  const min = field.min ?? 0;
  const max = field.max ?? 50;
  const canAdd = items.length < max;

  function addItem() {
    if (!canAdd) return;
    onChange([...items, createEmptyItem(field)]);
  }

  function updateItem(id, key, nextValue) {
    onChange(items.map((item) => (item.id === id ? { ...item, [key]: nextValue } : item)));
  }

  function removeItem(id) {
    if (items.length <= min) return;
    onChange(items.filter((item) => item.id !== id));
  }

  function moveItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className={depth > 0 ? "rounded-xl border border-admin-line bg-white p-3" : ""}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className={`${depth > 0 ? "text-[13px]" : "text-sm"} font-semibold text-admin-ink`}>
            {field.label}
            <span className="ml-2 rounded-full bg-admin-sand px-2 py-0.5 text-[11px] font-semibold tabular-nums text-admin-muted">
              {items.length}/{max}
            </span>
          </h3>
          {field.help && <p className="mt-1 max-w-md text-[11.5px] leading-relaxed text-admin-muted">{field.help}</p>}
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item, index) => {
          const displayTitle =
            item[field.itemTitleField] ||
            item.name ||
            item.title ||
            item.heading ||
            item.caption ||
            item.alt ||
            `${field.itemLabel || "Item"} ${index + 1}`;
          return (
            <div
              key={item.id || index}
              className="rounded-2xl border border-admin-line bg-admin-bg/45 p-4"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-admin-ink px-1.5 text-[11px] font-semibold text-white tabular-nums">
                    {index + 1}
                  </span>
                  <span className="truncate text-[13px] font-semibold text-admin-ink">{displayTitle}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${field.itemLabel || "item"} ${index + 1} up`}
                    title="Move up"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-admin-muted hover:bg-white hover:text-admin-ink disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <i className="fas fa-arrow-up text-[11px]" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === items.length - 1}
                    aria-label={`Move ${field.itemLabel || "item"} ${index + 1} down`}
                    title="Move down"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-admin-muted hover:bg-white hover:text-admin-ink disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <i className="fas fa-arrow-down text-[11px]" aria-hidden="true"></i>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={items.length <= min}
                    aria-label={`Remove ${field.itemLabel || "item"} ${index + 1}`}
                    title={items.length <= min ? `At least ${min} required` : "Remove"}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-admin-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-admin-muted"
                  >
                    <i className="fas fa-trash-can text-[11px]" aria-hidden="true"></i>
                  </button>
                </div>
              </div>

              <div className={depth >= 1 ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2"}>
                {(field.fields || []).map((child) => (
                  <div key={child.name} className={child.type === "image" || child.type === "list" ? "sm:col-span-2 xl:col-span-1 2xl:col-span-2" : ""}>
                    <FieldRenderer
                      field={child}
                      value={item[child.name]}
                      onChange={(nextValue) => updateItem(item.id, child.name, nextValue)}
                      onUploadingChange={onUploadingChange}
                      depth={depth + 1}
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addItem}
        disabled={!canAdd}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-admin-line bg-white px-4 py-3 text-[13px] font-semibold text-admin-ink hover:border-pink-mid hover:text-pink-brand disabled:cursor-not-allowed disabled:opacity-50 transition"
      >
        <i className="fas fa-plus text-[11px]" aria-hidden="true"></i>
        {canAdd ? `Add ${(field.itemLabel || "item").toLowerCase()}` : `Maximum ${max} reached`}
      </button>
    </div>
  );
}

export function FieldRenderer({ field, value, onChange, onUploadingChange, depth = 0 }) {
  switch (field.type) {
    case "image":
      return <ImageField field={field} value={value} onChange={onChange} onUploadingChange={onUploadingChange} />;
    case "textarea":
      return <TextareaField field={field} value={value} onChange={onChange} />;
    case "select":
      return <SelectField field={field} value={value} onChange={onChange} />;
    case "list":
      return (
        <ListEditor
          field={field}
          value={value}
          onChange={onChange}
          onUploadingChange={onUploadingChange}
          depth={depth}
        />
      );
    case "link":
    case "text":
    default:
      return <TextField field={field} value={value} onChange={onChange} />;
  }
}
