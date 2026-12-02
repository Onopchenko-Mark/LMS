import { History } from "lucide-react";
import IconButton from "../Buttons/IconButton";
import LinkButton from "../Buttons/LinkButton";
import DetailsRow from "./DetailsRow";
import { CommonCardProps } from "./Card";
import { useState } from "react";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import Button from "../Buttons/Button";
import { formatDateTime } from "@/utils/dueDate";
import Modal from "../layouts/Modal";

const ManageCourseCard = ({ course, onDelete }: CommonCardProps) => {
  const { _id, title, visibility, difficulty, students, price, updatedAt } =
    course;
  // My Courses also lists the courses the caller assists in; a TA cannot delete them
  const isTa = course.role === "ta";

  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);

  const handleDelete = async () => {
    try {
      await api.delete(`/courses/${_id}`);
      toast.success("Successfully Delete the Course!");
      setDeleteModalOpen(false);
      if (onDelete) {
        onDelete();
      }
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <>
      {/* INTERACTION ICONS */}
      {!isTa && (
        <div className="flex flex-col gap-2 items-center absolute top-4 right-4">
          <IconButton icon={"close"} onClick={() => setDeleteModalOpen(true)} />
        </div>
      )}

      {/* TITLE SECTION */}
      <div className="h-fit flex-col justify-start items-start flex">
        <div className="flex gap-2 items-center">
          <h3 className="text-lms-black-600">{title}</h3>
          {isTa && (
            <span className="label-sm px-2 rounded-full bg-purple-100 text-lms-purple-600">
              TA
            </span>
          )}
        </div>
        {/* TODO: get rating for course */}
        {/* {rating ? (
            <div className="label-bold ">
              {rating}/5 <span className="label-sm">({reviews} reviews)</span>
            </div>
          ) : ( */}
        <div className="label-bold text-lms-black-100"> No Reviews</div>
        {/* )} */}
      </div>
      {/* INFO SECTION */}
      <div className="grid grid-cols-2 w-full h-fit gap-2 place-content-center">
        {course.status === "Published" && (
          <DetailsRow
            text={visibility}
            icon="status"
            highlightColor={
              visibility === "Public" || visibility === "Private"
                ? "green"
                : visibility === "Draft"
                ? "yellow"
                : "red"
            }
          />
        )}

        {difficulty && <DetailsRow text={difficulty} icon="level" />}
        {/* <DetailsRow
            text={`${lessons} Lesson${lessons > 1 ? "s" : ""}`}
            icon={"lessons"}
          /> */}
        {course.status === "Published" && (
          <DetailsRow
            text={`${students.length ? students.length : "No"} students`}
            icon="students"
          />
        )}
        {/* <DetailsRow text={`${lessons} lessons`} icon="lessons" /> */}
        <DetailsRow text={price ? `$${price}` : "Free"} icon="price" />
        {/* <DetailsRow text={duration} icon="duration" /> */}
      </div>
      {/* BUTTON SECTION */}
      <div className="flex justify-between items-center w-full ">
        <div className="flex h-fit gap-2 items-center">
          <History color="var(--black-100)" />
          <div className="label-sm" data-testid="updated-at">
            Updated: <br />
            {formatDateTime(updatedAt)}
          </div>
        </div>
        <LinkButton text={"Enter"} href={`/manageCourses/${_id}/modules`} />
      </div>

      {deleteModalOpen && (
        <Modal
          title="Do you confirm the deletion?"
          closeModal={() => setDeleteModalOpen(false)}
        >
          <div className="flex flex-row gap-6 justify-center">
            <Button
              text="Cancel"
              appearance="hollow"
              onClick={() => setDeleteModalOpen(false)}
            />
            <Button text="Delete" appearance="normal" onClick={handleDelete} />
          </div>
        </Modal>
      )}
    </>
  );
};

export default ManageCourseCard;
