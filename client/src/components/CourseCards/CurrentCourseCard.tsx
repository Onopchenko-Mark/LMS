import { CommonCardProps } from "./Card";
import LinkButton from "../Buttons/LinkButton";

const CurrentCourseCard = ({ course }: CommonCardProps) => {
  const { _id, title, description } = course;

  // Crops very long descriptions
  const croppedDescription =
    description?.length >= 70 ? `${description.slice(0, 67)}...` : description;

  return (
    <>
      {/* TITLE SECTION */}
      <div className="flex w-full justify-between items-start gap-4">
        <div className="flex flex-col w-full items-start">
          <div className="h-fit flex-col justify-start items-start flex gap-2">
            <h3 className="text-lms-purple-500 [overflow-wrap:anywhere]">
              {title}
            </h3>
            <div className="label-sm text-lms-black-200 [overflow-wrap:anywhere]">
              {croppedDescription}
            </div>
          </div>
        </div>
      </div>

      {/* BUTTON SECTION */}
      <LinkButton
        className="mt-auto"
        text={"Go to Class"}
        href={`/currentCourses/${_id}/modules`}
      />
    </>
  );
};

export default CurrentCourseCard;
