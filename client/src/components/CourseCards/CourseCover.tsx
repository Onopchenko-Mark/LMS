type CourseCoverProps = {
  title: string;
  image?: string;
};

// Indigo, violet, navy and slate around the palette in globals.css
const GRADIENTS = [
  ["#8f96e0", "var(--purple-600)"],
  ["var(--black-500)", "#4a5aa8"],
  ["#6b5bb8", "var(--black-400)"],
  ["#3d6f8e", "var(--black-500)"],
  ["var(--purple-500)", "#2b2f66"],
  ["var(--black-200)", "#9aa3c7"],
];
const SMALL_WORDS = new Set(["a", "an", "and", "for", "in", "of", "on", "the", "to", "with"]);

// FNV-1a: a stable, well-spread number from a string.
const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

// "Intro to Programming (Demo)" -> "IP": the first letters of the first two words that count.
export const initials = (title: string) => {
  const words = (title.replace(/\(.*?\)/g, "").match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !SMALL_WORDS.has(w.toLowerCase()));
  return words.slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "C";
};

// The cover's dotted gradient for a title: the same every time, different across courses.
export const coverBackground = (title: string) => {
  const h = hash(title);
  const [from, to] = GRADIENTS[h % GRADIENTS.length];
  return `radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px), linear-gradient(${120 + (h % 5) * 15}deg, ${from}, ${to})`;
};

// A course card's banner: the course's own image, or a gradient with its initials picked by its
// title (not its id, so the nightly demo reset and the create preview keep the same cover).
const CourseCover = ({ title, image }: CourseCoverProps) => (
  <div className="relative w-full aspect-[2/1] overflow-hidden">
    {image ? (
      // A course image of unknown size and host; next/image adds nothing here.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" className="w-full h-full object-cover" />
    ) : (
      <div
        aria-hidden
        data-testid="course-cover"
        className="w-full h-full flex items-end p-6"
        style={{ backgroundImage: coverBackground(title), backgroundSize: "14px 14px, 100% 100%" }}
      >
        <span
          className={`absolute -bottom-16 size-48 rounded-full border-[28px] border-white/10 ${hash(title) % 2 ? "-right-12" : "right-1/4"}`}
        />
        <span className="relative font-inter text-5xl font-semibold tracking-tight text-white/90">{initials(title)}</span>
      </div>
    )}
  </div>
);

export default CourseCover;
