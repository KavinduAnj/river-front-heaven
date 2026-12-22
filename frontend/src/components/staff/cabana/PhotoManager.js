
"use client";

import { useState } from "react";
import {
    ImagePlus,
    Trash2,
    Star,
    ImageOff,
    Plus,
} from "lucide-react";

export function PhotoManager({
    value = "",
    onChange,
    disabled = false,
}) {
    const [newUrl, setNewUrl] = useState("");
    const [error, setError] = useState("");

    const photos = value
        .split("\n")
        .map((url) => url.trim())
        .filter(Boolean);

    function isValidUrl(value) {
        try {
            const url = new URL(value);

            return (
                url.protocol === "http:" ||
                url.protocol === "https:"
            );
        } catch {
            return false;
        }
    }

    function addPhoto() {
        if (disabled) return;

        const url = newUrl.trim();

        setError("");

        if (!url) {
            setError("Please enter a photo URL.");
            return;
        }

        if (!isValidUrl(url)) {
            setError("Please enter a valid HTTP or HTTPS URL.");
            return;
        }

        if (photos.includes(url)) {
            setError("This photo has already been added.");
            return;
        }

        onChange([...photos, url].join("\n"));
        setNewUrl("");
    }

    function removePhoto(index) {
        if (disabled) return;

        onChange(
            photos
                .filter((_, i) => i !== index)
                .join("\n")
        );

        setError("");
    }

    function setCoverPhoto(index) {
        if (disabled) return;

        const updatedPhotos = [...photos];

        const [selectedPhoto] = updatedPhotos.splice(
            index,
            1
        );

        updatedPhotos.unshift(selectedPhoto);

        onChange(updatedPhotos.join("\n"));
        setError("");
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="font-semibold text-ink">
                    Photo Gallery
                </h3>

                <span className="text-xs text-muted">
                    {photos.length} photos
                </span>
            </div>

            {photos.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-surface p-6 text-muted">
                    <ImageOff size={36} />

                    <p className="mt-3 font-medium">
                        No photos added yet
                    </p>

                    <p className="mt-1 text-center text-xs">
                        Add photo URLs to display your cabana
                        on the public website.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                    {photos.map((url, index) => (
                        <div
                            key={`${url}-${index}`}
                            className="overflow-hidden rounded-xl border border-line bg-white"
                        >
                            <PhotoPreview
                                url={url}
                                index={index}
                            />

                            <div className="space-y-3 p-3">
                                {index === 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                                        <Star size={13} />
                                        Cover Photo
                                    </span>
                                )}

                                <p
                                    className="truncate text-xs text-muted"
                                    title={url}
                                >
                                    {url}
                                </p>

                                {!disabled && (
                                    <div className="flex flex-wrap gap-2">
                                        {index !== 0 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCoverPhoto(index)
                                                }
                                                className="flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-xs hover:bg-surface"
                                            >
                                                <Star size={14} />
                                                Set as Cover
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                removePhoto(index)
                                            }
                                            className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100"
                                        >
                                            <Trash2 size={14} />
                                            Remove
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {!disabled && (
                <div className="space-y-3 rounded-xl border border-line p-4">
                    <div className="flex items-center gap-2">
                        <ImagePlus
                            size={18}
                            className="text-brand"
                        />

                        <label
                            htmlFor="cabana-photo-url"
                            className="text-sm font-semibold"
                        >
                            Add New Photo
                        </label>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                            id="cabana-photo-url"
                            type="url"
                            value={newUrl}
                            onChange={(event) => {
                                setNewUrl(event.target.value);
                                setError("");
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    addPhoto();
                                }
                            }}
                            placeholder="https://example.com/photo.jpg"
                            className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                        />

                        <button
                            type="button"
                            onClick={addPhoto}
                            className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
                        >
                            <Plus size={16} />
                            Add Photo
                        </button>
                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="text-sm text-red-600"
                        >
                            {error}
                        </p>
                    )}

                    <p className="text-xs text-muted">
                        The first photo will be displayed as
                        the cover photo on the public website.
                    </p>

                    <p className="text-xs text-muted">
                        Changes are published only after you
                        save the cabana details successfully.
                    </p>
                </div>
            )}
        </div>
    );
}

function PhotoPreview({ url, index }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <div className="flex h-40 flex-col items-center justify-center bg-surface text-muted">
                <ImageOff size={28} />

                <p className="mt-2 text-xs">
                    Unable to load photo
                </p>
            </div>
        );
    }

    return (
        // Arbitrary external photo URLs are supported.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={url}
            alt={`Cabana photo ${index + 1}`}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-40 w-full object-cover"
        />
    );
}
