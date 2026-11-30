import type { GradedItem } from "@/schema/gradebook.types";
import { unallocatedWeight } from "@/utils/gradebook";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
ChartJS.register(ArcElement, Tooltip, Legend);

// Every graded item's share of the course grade, plus the weight no item has yet.
export default function WeightChart({ items }: { items: Pick<GradedItem, "title" | "weight">[] }) {
  const unallocated = unallocatedWeight(items);
  const hue = (i: number, lightness: number) => `hsl(${(i * 360) / items.length}, 70%, ${lightness}%)`;
  const data = {
    labels: [...items.map((item) => item.title), "Unallocated"],
    datasets: [
      {
        data: [...items.map((item) => item.weight), unallocated],
        backgroundColor: [...items.map((_, i) => hue(i, 50)), "#e0e0e0"],
        hoverBackgroundColor: [...items.map((_, i) => hue(i, 30)), "#59595c"],
      },
    ],
  };

  return (
    <div className="w-full max-w-md self-center flex flex-col items-center gap-6 p-6 bg-white/30 rounded-lg shadow-medium outline outline-2 outline-white/80 backdrop-blur-lg">
      <h3 className="text-lms-purple-600 text-center">Grade Weight Distributions</h3>
      <Doughnut data={data} options={{ plugins: { legend: { position: "bottom" } } }} />
      <div className="flex flex-col gap-1 items-center">
        <div className="label-sm">
          Allocated: <span className="text-lms-purple-600 label-bold">{Math.round((100 - unallocated) * 100) / 100}%</span>
        </div>
        <div className="label-sm">
          Unallocated: <span className="text-lms-purple-600 label-bold">{unallocated}%</span>
        </div>
      </div>
    </div>
  );
}
