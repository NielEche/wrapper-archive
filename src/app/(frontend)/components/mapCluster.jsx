'use client'

import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import * as L from 'leaflet';
// leaflet.markercluster v2: imported as a normal ES module
import { MarkerClusterGroup } from 'leaflet.markercluster';

// Escape text before putting it into popup HTML
const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Plain text from Payload rich text, trimmed to maxLength (same as before)
const getPlainText = (content, maxLength) => {
  if (!content || !content.root || !content.root.children) return '';
  const plainText = content.root.children
    .flatMap((node) => node.children?.map((child) => child.text) || [])
    .join(' ');
  return maxLength && plainText.length > maxLength
    ? `${plainText.slice(0, maxLength)}....`
    : plainText;
};

// Single wrapper marker: its cover image in a circle (same as before)
const createIcon = (url) =>
  L.icon({
    iconUrl: url,
    iconSize: [50, 50],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
    className: 'circular-marker border-2',
  });

// Small circles inside the big circle (60x60 inner area, centre at 30,30).
// Each layout: circle size, then the centre point of each small circle.
const THUMB_LAYOUTS = {
  1: { size: 40, centres: [[30, 30]] },
  2: { size: 26, centres: [[16.5, 30], [43.5, 30]] },
  3: { size: 24, centres: [[30, 14], [16.1, 38], [43.9, 38]] },
  4: { size: 22, centres: [[18, 18], [42, 18], [18, 42], [42, 42]] },
};

// Group marker: up to 4 different wrappers as small circles inside one big circle, plus a count badge
const createClusterIcon = (cluster) => {
  const count = cluster.getChildCount();

  // One thumbnail per different wrapper (skip repeats of the same cover image)
  const coverUrls = [];
  cluster.getAllChildMarkers().forEach((marker) => {
    const url = marker.options?.coverUrl;
    if (url && !coverUrls.includes(url) && coverUrls.length < 4) coverUrls.push(url);
  });

  const layout = THUMB_LAYOUTS[coverUrls.length];
  const thumbs = layout
    ? coverUrls
        .map((url, i) => {
          const [cx, cy] = layout.centres[i];
          const half = layout.size / 2;
          return `<img src="${escapeHtml(url)}" alt="" style="position:absolute;left:${cx - half}px;top:${cy - half}px;width:${layout.size}px;height:${layout.size}px;box-sizing:border-box;object-fit:cover;border-radius:50%;border:1.5px solid #000;background:#fff;" />`;
        })
        .join('')
    : '';

  return L.divIcon({
    html: `
      <div style="position:relative;width:64px;height:64px;box-sizing:border-box;border-radius:50%;border:2px solid #000;background:#f0ede6;">
        ${thumbs}
        <span style="position:absolute;top:-6px;right:-6px;min-width:24px;height:24px;padding:0 6px;box-sizing:border-box;border-radius:12px;background:#000;color:#fff;font-size:12px;font-weight:700;line-height:24px;text-align:center;font-family:sans-serif;">${count}</span>
      </div>`,
    className: '',
    iconSize: L.point(64, 64),
    iconAnchor: [32, 32],
  });
};

// Popup content (same information as before: image, title, description, Explore link, location)
const buildPopup = (archive, location) => {
  const coverUrl = archive.coverImage?.url;
  const description = archive.description
    ? getPlainText(archive.description, 200)
    : 'No description available.';

  return `
    <div style="width:200px;">
      ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(archive.title)}" style="width:200px;height:150px;object-fit:contain;padding:16px 0;display:block;" />` : ''}
      <h3 class="font-black py-2 text-lg">${escapeHtml(archive.title)}</h3>
      <div class="DMSans-Regular text-xs leading-tight text-justify">${escapeHtml(description)}</div>
      <a class="flex text-black text-base pt-2 underline" href="/archives/${escapeHtml(archive.slug)}">Explore</a>
      ${location.description ? `<p class="font-black">${escapeHtml(location.description)}</p>` : ''}
    </div>`;
};

export default function MapCluster({ archives }) {
  const map = useMap();

  useEffect(() => {
    const clusterGroup = new MarkerClusterGroup({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true, // click a group to zoom in
      spiderfyOnMaxZoom: true, // wrappers on the exact same spot fan out in a circle
      spiderfyDistanceMultiplier: 2.2, // extra space so the image markers don't overlap
      maxClusterRadius: 45,
      iconCreateFunction: createClusterIcon,
    });

    (archives || []).forEach((archive) => {
      (archive.locations || []).forEach((location) => {
        const lat = Number(location.latitude);
        const lng = Number(location.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const coverUrl = archive.coverImage?.url;
        const marker = L.marker([lat, lng], {
          ...(coverUrl ? { icon: createIcon(coverUrl) } : {}),
          coverUrl,
        });

        marker.bindPopup(buildPopup(archive, location), { maxWidth: 240 });
        clusterGroup.addLayer(marker);
      });
    });

    map.addLayer(clusterGroup);

    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [map, archives]);

  return null;
}