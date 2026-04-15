import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Building2,
  FileText,
  MapPin,
  Tag,
  Upload,
  X,
  Loader2,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import {
  useBuildings,
  useCategories,
  useCheckIncidentDuplicates,
  useCreateIncident,
} from "@/hooks/useIncidents";
import type { Incident } from "@/types";
import { cn } from "@/lib/utils";

type PreviewFile = {
  file: File;
  previewUrl: string;
};

type IncidentDraftStorage = {
  formData: {
    title: string;
    description: string;
    buildingId: string;
    locationDetail: string;
    categoryId: string;
    customCategoryName: string;
  };
  mediaFiles: {
    name: string;
    type: string;
    size: number;
  }[];
};

type NewReportLocationState = {
  draft?: {
    title: string;
    description: string;
    buildingId: string;
    locationDetail: string;
    categoryId: string;
    customCategoryName: string;
  };
  mediaFiles?: File[];
  possibleDuplicates?: Incident[];
};

type FieldKey =
  | "title"
  | "description"
  | "buildingId"
  | "locationDetail"
  | "categoryId"
  | "customCategoryName"
  | null;

const DUPLICATE_REVIEW_STORAGE_KEY = "incident_duplicate_review_data";
const INCIDENT_DRAFT_STORAGE_KEY = "incident_form_draft";

const StudentNewReport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as NewReportLocationState | null;

  const checkDuplicates = useCheckIncidentDuplicates();
  const createIncident = useCreateIncident();

  const { data: categories = [], isLoading: categoriesLoading } =
    useCategories();
  const { data: buildings = [], isLoading: buildingsLoading } = useBuildings();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    buildingId: "",
    locationDetail: "",
    categoryId: "",
    customCategoryName: "",
  });

  const [mediaFiles, setMediaFiles] = useState<PreviewFile[]>([]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [highlightedField, setHighlightedField] = useState<FieldKey>(null);

  const titleRef = useRef<HTMLInputElement | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const buildingRef = useRef<HTMLButtonElement | null>(null);
  const locationDetailRef = useRef<HTMLInputElement | null>(null);
  const categoryRef = useRef<HTMLButtonElement | null>(null);
  const customCategoryRef = useRef<HTMLInputElement | null>(null);
  const errorBannerRef = useRef<HTMLDivElement | null>(null);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === formData.categoryId),
    [categories, formData.categoryId],
  );

  const isOtherCategory = selectedCategory?.name?.toLowerCase() === "other";

  const MAX_FILES = 5;
  const MAX_FILE_SIZE = 25 * 1024 * 1024;

  useEffect(() => {
    if (locationState?.draft) {
      setFormData(locationState.draft);

      if (locationState.mediaFiles?.length) {
        const restoredFiles = locationState.mediaFiles.map((file) => ({
          file,
          previewUrl: URL.createObjectURL(file),
        }));
        setMediaFiles(restoredFiles);
        setMediaError(null);
      }

      return;
    }

    const savedDraft = sessionStorage.getItem(INCIDENT_DRAFT_STORAGE_KEY);

    if (!savedDraft) return;

    try {
      const parsed = JSON.parse(savedDraft) as IncidentDraftStorage;
      setFormData(parsed.formData);

      if (parsed.mediaFiles?.length) {
        setMediaError(
          "Your draft was restored. Please re-attach your media files before submitting.",
        );
      }
    } catch {
      sessionStorage.removeItem(INCIDENT_DRAFT_STORAGE_KEY);
    }
  }, [locationState]);

  useEffect(() => {
    return () => {
      mediaFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [mediaFiles]);

  useEffect(() => {
    if (!highlightedField) return;

    const timer = window.setTimeout(() => {
      setHighlightedField(null);
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [highlightedField]);

  useEffect(() => {
    if (!isOtherCategory && formData.customCategoryName) {
      setFormData((prev) => ({
        ...prev,
        customCategoryName: "",
      }));
    }
  }, [isOtherCategory, formData.customCategoryName]);

  const getFieldRef = (field: FieldKey) => {
    switch (field) {
      case "title":
        return titleRef.current;
      case "description":
        return descriptionRef.current;
      case "buildingId":
        return buildingRef.current;
      case "locationDetail":
        return locationDetailRef.current;
      case "categoryId":
        return categoryRef.current;
      case "customCategoryName":
        return customCategoryRef.current;
      default:
        return null;
    }
  };

  const getFieldFromErrorMessage = (message: string): FieldKey => {
    const normalized = message.toLowerCase();

    if (normalized.includes("title must")) return "title";
    if (normalized.includes("title,") || normalized.includes("title "))
      return "title";

    if (
      normalized.includes("description must") ||
      normalized.includes("description is required")
    ) {
      return "description";
    }

    if (normalized.includes("building")) return "buildingId";

    if (
      normalized.includes("location detail") ||
      normalized.includes("locationdetail")
    ) {
      return "locationDetail";
    }

    if (
      normalized.includes("selected category is invalid") ||
      normalized.includes("categoryid") ||
      normalized.includes("category is required")
    ) {
      return "categoryId";
    }

    if (normalized.includes("custom category")) return "customCategoryName";

    return null;
  };

  const scrollToField = (field: FieldKey) => {
    if (!field) {
      errorBannerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    const element = getFieldRef(field);

    if (!element) {
      errorBannerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setHighlightedField(field);

    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    window.setTimeout(() => {
      element.focus();
    }, 350);
  };

  const handleMutationError = (message?: string) => {
    const resolvedMessage = message || "Something went wrong";
    const field = getFieldFromErrorMessage(resolvedMessage);
    scrollToField(field);
  };

  const buildIncidentFormData = (filesToUse?: PreviewFile[]) => {
    const data = new FormData();
    data.append("title", formData.title.trim());
    data.append("description", formData.description.trim());
    data.append("buildingId", formData.buildingId);
    data.append("locationDetail", formData.locationDetail.trim());
    data.append("categoryId", formData.categoryId);

    if (isOtherCategory && formData.customCategoryName.trim()) {
      data.append("customCategoryName", formData.customCategoryName.trim());
    }

    const files = filesToUse ?? mediaFiles;
    files.forEach((item) => {
      data.append("media", item.file);
    });

    return data;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHighlightedField(null);

    checkDuplicates.mutate(
      {
        title: formData.title.trim(),
        description: formData.description.trim(),
        buildingId: formData.buildingId,
        locationDetail: formData.locationDetail.trim(),
        categoryId: formData.categoryId,
        customCategoryName:
          isOtherCategory && formData.customCategoryName.trim()
            ? formData.customCategoryName.trim()
            : undefined,
      },
      {
        onSuccess: (result) => {
          const draftPayload = {
            formData: {
              title: formData.title.trim(),
              description: formData.description.trim(),
              buildingId: formData.buildingId,
              locationDetail: formData.locationDetail.trim(),
              categoryId: formData.categoryId,
              customCategoryName: formData.customCategoryName.trim(),
            },
            mediaFiles: mediaFiles.map((item) => ({
              name: item.file.name,
              type: item.file.type,
              size: item.file.size,
            })),
          };

          sessionStorage.setItem(
            INCIDENT_DRAFT_STORAGE_KEY,
            JSON.stringify(draftPayload),
          );

          if (result.duplicateWarning) {
            sessionStorage.setItem(
              DUPLICATE_REVIEW_STORAGE_KEY,
              JSON.stringify({
                draft: draftPayload.formData,
                possibleDuplicates: result.possibleDuplicates,
              }),
            );

            navigate("/student/review-duplicates", {
              state: {
                draft: draftPayload.formData,
                possibleDuplicates: result.possibleDuplicates,
                mediaFiles: mediaFiles.map((item) => item.file),
              },
            });
            return;
          }

          const incidentData = buildIncidentFormData();

          createIncident.mutate(incidentData, {
            onSuccess: () => {
              sessionStorage.removeItem(INCIDENT_DRAFT_STORAGE_KEY);
              sessionStorage.removeItem(DUPLICATE_REVIEW_STORAGE_KEY);
              navigate("/student/my-incidents");
            },
            onError: (error) => {
              handleMutationError(error.message);
            },
          });
        },
        onError: (error) => {
          handleMutationError(error.message);
        },
      },
    );
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setMediaError(null);

    if (files.length === 0) return;

    if (mediaFiles.length + files.length > MAX_FILES) {
      setMediaError(`You can upload a maximum of ${MAX_FILES} files`);
      e.target.value = "";
      return;
    }

    const invalidSize = files.find((file) => file.size > MAX_FILE_SIZE);
    if (invalidSize) {
      setMediaError("Each file must be 25MB or less");
      e.target.value = "";
      return;
    }

    const invalidType = files.find(
      (file) =>
        !file.type.startsWith("image/") && !file.type.startsWith("video/"),
    );
    if (invalidType) {
      setMediaError("Only image and video files are allowed");
      e.target.value = "";
      return;
    }

    const newFiles = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setMediaFiles((prev) => [...prev, ...newFiles]);
    e.target.value = "";
  };

  const removeMedia = (indexToRemove: number) => {
    setMediaFiles((prev) => {
      const item = prev[indexToRemove];
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((_, index) => index !== indexToRemove);
    });
  };

  const isBusy = checkDuplicates.isPending || createIncident.isPending;
  const errorMessage =
    checkDuplicates.error?.message || createIncident.error?.message || null;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="container mx-auto max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-8">
            <h1 className="mb-2 text-2xl font-bold text-foreground">
              Report an Incident
            </h1>
            <p className="text-muted-foreground">
              Fill out the form below to submit a new incident report
            </p>
          </div>

          {errorMessage && (
            <motion.div
              ref={errorBannerRef}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
            >
              {errorMessage}
            </motion.div>
          )}

          <Card className="border-border bg-white p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={titleRef}
                    id="title"
                    placeholder="Brief description of the issue"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    className={cn(
                      "h-11 pl-10 transition-all",
                      highlightedField === "title" &&
                        "border-red-400 ring-2 ring-red-500",
                    )}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  ref={descriptionRef}
                  id="description"
                  placeholder="Provide more details about the incident..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className={cn(
                    "min-h-[120px] resize-none transition-all",
                    highlightedField === "description" &&
                      "border-red-400 ring-2 ring-red-500",
                  )}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="building">Building</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Select
                    value={formData.buildingId}
                    onValueChange={(value: string) =>
                      setFormData((prev) => ({
                        ...prev,
                        buildingId: value,
                      }))
                    }
                    disabled={buildingsLoading}
                  >
                    <SelectTrigger
                      ref={buildingRef}
                      className={cn(
                        "h-11 pl-10 transition-all",
                        highlightedField === "buildingId" &&
                          "border-red-400 ring-2 ring-red-500",
                      )}
                    >
                      <SelectValue
                        placeholder={
                          buildingsLoading
                            ? "Loading buildings..."
                            : "Select a building"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {buildings.map((building) => (
                        <SelectItem key={building.id} value={building.id}>
                          {building.code
                            ? `${building.name} (${building.code})`
                            : building.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="locationDetail">Location Detail</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={locationDetailRef}
                    id="locationDetail"
                    placeholder="Room number, floor, corridor, lab, etc."
                    value={formData.locationDetail}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        locationDetail: e.target.value,
                      }))
                    }
                    className={cn(
                      "h-11 pl-10 transition-all",
                      highlightedField === "locationDetail" &&
                        "border-red-400 ring-2 ring-red-500",
                    )}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Select
                    value={formData.categoryId}
                    onValueChange={(value: string) =>
                      setFormData((prev) => ({
                        ...prev,
                        categoryId: value,
                        customCategoryName: "",
                      }))
                    }
                    disabled={categoriesLoading}
                  >
                    <SelectTrigger
                      ref={categoryRef}
                      className={cn(
                        "h-11 pl-10 transition-all",
                        highlightedField === "categoryId" &&
                          "border-red-400 ring-2 ring-red-500",
                      )}
                    >
                      <SelectValue
                        placeholder={
                          categoriesLoading
                            ? "Loading categories..."
                            : "Select a category"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isOtherCategory && (
                <div className="space-y-2">
                  <Label htmlFor="customCategoryName">Custom Category</Label>
                  <Input
                    ref={customCategoryRef}
                    id="customCategoryName"
                    placeholder="Describe the category, e.g. Wifi disconnect"
                    value={formData.customCategoryName}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        customCategoryName: e.target.value,
                      }))
                    }
                    className={cn(
                      "h-11 transition-all",
                      highlightedField === "customCategoryName" &&
                        "border-red-400 ring-2 ring-red-500",
                    )}
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label>Media</Label>
                <div>
                  <label className="flex min-h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-gray-50 p-4 transition-colors hover:border-primary/50">
                    <div className="flex flex-col items-center justify-center">
                      <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
                      <p className="text-center text-sm text-muted-foreground">
                        Upload up to 5 images/videos
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Max 25MB per file
                      </p>
                    </div>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*,video/*"
                      multiple
                      onChange={handleMediaChange}
                    />
                  </label>

                  {mediaError && (
                    <p className="mt-2 text-sm text-red-600">{mediaError}</p>
                  )}
                </div>

                {mediaFiles.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
                    {mediaFiles.map((item, index) => {
                      const isVideo = item.file.type.startsWith("video/");

                      return (
                        <div
                          key={`${item.file.name}-${index}`}
                          className="relative overflow-hidden rounded-lg border border-border bg-white"
                        >
                          <button
                            type="button"
                            onClick={() => removeMedia(index)}
                            className="absolute right-2 top-2 z-10 rounded-full border border-border bg-white p-1.5 shadow-sm hover:bg-gray-50"
                          >
                            <X className="h-4 w-4 text-muted-foreground" />
                          </button>

                          <div className="flex h-32 items-center justify-center overflow-hidden bg-gray-100">
                            {isVideo ? (
                              <video
                                src={item.previewUrl}
                                className="h-full w-full object-cover"
                                muted
                                playsInline
                                preload="metadata"
                              />
                            ) : (
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>

                          <div className="flex items-center gap-2 truncate p-2 text-xs text-muted-foreground">
                            {isVideo ? (
                              <Video className="h-3.5 w-3.5 flex-shrink-0" />
                            ) : (
                              <ImageIcon className="h-3.5 w-3.5 flex-shrink-0" />
                            )}
                            <span className="truncate">{item.file.name}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                className="h-11 w-full bg-primary text-white hover:bg-primary/90"
                disabled={
                  isBusy ||
                  !formData.title.trim() ||
                  !formData.description.trim() ||
                  !formData.buildingId ||
                  !formData.locationDetail.trim() ||
                  !formData.categoryId ||
                  (isOtherCategory && !formData.customCategoryName.trim())
                }
              >
                {checkDuplicates.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking duplicates...
                  </>
                ) : createIncident.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </form>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default StudentNewReport;
