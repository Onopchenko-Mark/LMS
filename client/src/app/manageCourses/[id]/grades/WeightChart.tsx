import Assignment from "@/schema/assignment.types";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
ChartJS.register(ArcElement, Tooltip, Legend);

type WeightChartProps = {
  assignments: Assignment[];
};

export default function AssignmentWeightChart({
  assignments,
}: WeightChartProps) {
  const totalWeight = assignments.reduce(
    (acc, assignment) => acc + assignment.weight,
    0
  );
  const assignmentWeights = assignments.map((assignment) => assignment.weight);
  const assignmentNames = assignments.map((assignment) => assignment.title);
  const assignmentColors = Array.from(
    { length: assignments.length },
    (_, i) => `hsl(${(i * 360) / assignments.length}, 70%, 50%)`
  );
  const assignmentColorsOnHover = Array.from(
    { length: assignments.length },
    (_, i) => `hsl(${(i * 360) / assignments.length}, 70%, 30%)`
  );

  const data = {
    labels: [...assignmentNames, "Remaining"],
    datasets: [
      {
        data: [...assignmentWeights, 100 - totalWeight],
        backgroundColor: [...assignmentColors, "#e0e0e0"],
        hoverBackgroundColor: [...assignmentColorsOnHover, "#59595c"],
      },
    ],
  };

  return (
    <div className="w-full h-fit flex flex-col items-center gap-6 p-6 bg-white/30 rounded-lg shadow-medium outline outline-2 outline-white/80 backdrop-blur-lg  transition cursor-pointer sticky top-24 z-10">
      <h3 className="text-lms-purple-600 text-center">
        Grade Weight Distributions
      </h3>
      <Doughnut
        data={data}
        options={{
          plugins: {
            legend: {
              position: "bottom", // Move legend below the chart
            },
          },
        }}
      />
      <div className="flex flex-col gap-1 items-center">
        <div className="label-sm">
          Total Weight:{" "}
          <span className="text-lms-purple-600 label-bold">{totalWeight}%</span>
        </div>
        <div className="label-sm">
          Remaining Weight:{" "}
          <span className="text-lms-purple-600 label-bold">
            {100 - totalWeight}%
          </span>
        </div>
      </div>
    </div>
  );
}
