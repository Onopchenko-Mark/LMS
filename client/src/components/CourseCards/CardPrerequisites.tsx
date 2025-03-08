"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { act } from "@testing-library/react";

type CardPrerequisitesProps = {
  prerequisites: string[];
};

const CardPrerequisites = ({ prerequisites }: CardPrerequisitesProps) => {
  const [imageSrcs, setImageSrcs] = useState<string[]>([]);

  // Filters out the prerequisites that don't have corresponding logo images
  useEffect(() => {
    const fetchImages = async () => {
      const results = await Promise.all(
        prerequisites.map(async (prerequisite) => {
          const res = await fetch(`/api/logoExists?name=${prerequisite}.svg`);
          const data = await res.json();
          console.log(prerequisite, data.exists);
          return data.exists
            ? `/images/logos/${prerequisite.toLowerCase()}.svg`
            : null;
        })
      );
      act(() => {
        setImageSrcs(results.filter(Boolean) as string[]);
      });
    };
    fetchImages();
  }, [prerequisites]);

  return (
    <div className="absolute top-4 left-4 flex flex-col gap-2 items-center w-10">
      {imageSrcs.slice(0, 3).map((imageSrc, index) => (
        <div
          className="w-full aspect-square bg-white/60 p-1 outline outline-white/50 rounded-sm shadow-small backdrop-blur-lg before:absolute before:z-10 before:inset-0 before:shadow-[inset_0px_0px_8_rgba(255,255,255,0.9)]"
          key={index}
        >
          <Image src={imageSrc} alt={imageSrc} width={48} height={48} />
        </div>
      ))}
    </div>
  );
};

export default CardPrerequisites;
