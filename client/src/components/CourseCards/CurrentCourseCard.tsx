import { CommonCardProps } from "./Card";
import DetailsRow from "./DetailsRow";
import LinkButton from "../Buttons/LinkButton";

const CurrentCourseCard = ({ course }: CommonCardProps) => {
  const { _id, title, description, difficulty, modules } = course;
  const count = modules?.length ?? 0;

  return (
    <>
      <div className="flex min-w-0 flex-col gap-2">
        <h3 className="text-lms-purple-500 [overflow-wrap:anywhere]">{title}</h3>
        {/* Long descriptions end after two lines, at a word */}
        <div className="label-sm text-lms-black-200 line-clamp-2 [overflow-wrap:anywhere]">{description}</div>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {difficulty && <DetailsRow text={difficulty} icon="level" />}
        <DetailsRow text={count ? `${count} module${count > 1 ? "s" : ""}` : "No modules yet"} icon="lessons" />
      </div>

      <LinkButton text="Go to Class" href={`/currentCourses/${_id}/modules`} />
    </>
  );
};

export default CurrentCourseCard;
