import Image from "next/image";

// The logos in public/images/logos. Keep in sync with that folder.
const LOGOS = new Set(["java", "javascript", "markdown", "python", "text", "typescript"]);
const MAX_SHOWN = 3;

type CardPrerequisitesProps = {
  prerequisites: string[];
};

// Shows up to 3 logos for the prerequisites that have one, in list order.
const CardPrerequisites = ({ prerequisites }: CardPrerequisitesProps) => {
  const names = [...new Set(prerequisites.map((p) => p.trim().toLowerCase()))]
    .filter((name) => LOGOS.has(name))
    .slice(0, MAX_SHOWN);

  return (
    <div className="absolute top-4 left-4 flex flex-col gap-2 items-center w-10">
      {names.map((name) => (
        <div
          className="w-full aspect-square bg-white/60 p-1 outline outline-white/50 rounded-sm shadow-small backdrop-blur-lg inner-shadow-sm"
          key={name}
        >
          <Image src={`/images/logos/${name}.svg`} alt={name} width={48} height={48} />
        </div>
      ))}
    </div>
  );
};

export default CardPrerequisites;
