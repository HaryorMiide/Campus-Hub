import React, { useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCreateIncident } from "@/hooks/useIncidents";
import type { Incident } from "@/types";

const DUPLICATE_REVIEW_STORAGE_KEY = "incident_duplicate_review_data";
const INCIDENT_DRAFT_STORAGE_KEY = "incident_form_draft";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

type StoredDraft = {
  title: string;
  description: string;
  buildingId: string;
  locationDetail: string;
  categoryId: string;
  customCategoryName: string;
};

type StoredDuplicateReviewData = {
  draft: StoredDraft;
  possibleDuplicates: Incident[];
};

type DuplicateReviewLocationState = {
  draft?: StoredDraft;
  possibleDuplicates?: Incident[];
  mediaFiles?: File[];
};

const getStatusBadgeClass = (status: Incident["status"]) => {
  switch (status) {
    case "PENDING":
      return "status-pending";
    case "IN_PROGRESS":
      return "status-in-progress";
    case "RESOLVED":
      return "status-resolved";
    case "CLOSED":
      return "status-closed";
    default:
      return "";
  }
};

const getMediaUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
};

const DuplicateReview = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as DuplicateReviewLocationState | null;
  const createIncident = useCreateIncident();

  const storedData = useMemo(() => {
    if (locationState?.draft && locationState?.possibleDuplicates) {
      return {
        draft: locationState.draft,
        possibleDuplicates: locationState.possibleDuplicates,
        mediaFiles: locationState.mediaFiles || [],
      };
    }

    const raw = sessionStorage.getItem(DUPLICATE_REVIEW_STORAGE_KEY);
    if (!raw) return null;

    try {
      const parsed = JSON.parse(raw) as StoredDuplicateReviewData;
      return {
        ...parsed,
        mediaFiles: [] as File[],
      };
    } catch {
      return null;
    }
  }, [locationState]);

  const handleGoBack = () => {
    navigate("/student/new", {
      state: {
        draft: storedData?.draft,
        mediaFiles: storedData?.mediaFiles || [],
      },
    });
  };

  const handleSubmitAnyway = () => {
    if (!storedData?.draft) return;

    const data = new FormData();
    data.append("title", storedData.draft.title);
    data.append("description", storedData.draft.description);
    data.append("buildingId", storedData.draft.buildingId);
    data.append("locationDetail", storedData.draft.locationDetail);
    data.append("categoryId", storedData.draft.categoryId);

    if (storedData.draft.customCategoryName) {
      data.append("customCategoryName", storedData.draft.customCategoryName);
    }

    storedData.mediaFiles?.forEach((file) => {
      data.append("media", file);
    });

    createIncident.mutate(data, {
      onSuccess: () => {
        sessionStorage.removeItem(DUPLICATE_REVIEW_STORAGE_KEY);
        sessionStorage.removeItem(INCIDENT_DRAFT_STORAGE_KEY);
        navigate("/student/my-incidents");
      },
    });
  };

  if (!storedData) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="container mx-auto max-w-3xl">
          <Card className="p-8 text-center bg-white border-border">
            <p className="text-foreground font-medium mb-2">
              No duplicate review data found
            </p>
            <p className="text-muted-foreground mb-6">
              Start from the report form to check for similar incidents.
            </p>
            <Button asChild>
              <Link to="/student/new">Back to Report Form</Link>
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="container mx-auto max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Button
            variant="ghost"
            className="mb-6 text-muted-foreground hover:text-foreground"
            onClick={handleGoBack}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to form
          </Button>

          <Card className="p-6 md:p-8 bg-white border-border">
            <div className="flex items-start gap-3 mb-6">
              <AlertTriangle className="h-6 w-6 text-amber-600 mt-0.5" />
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Similar reports found
                </h1>
                <p className="text-muted-foreground mt-2">
                  These reports look similar to what you are about to submit.
                  Review them before deciding whether to continue.
                </p>
              </div>
            </div>

            {createIncident.error && (
              <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
                {createIncident.error.message}
              </div>
            )}

            <div className="space-y-4 mb-8">
              {storedData.possibleDuplicates.length > 0 ? (
                storedData.possibleDuplicates.map((incident) => {
                  const firstMedia = incident.media?.[0];
                  const mediaUrl = getMediaUrl(firstMedia?.url);
                  const isVideo = firstMedia?.type === "VIDEO";

                  return (
                    <div
                      key={incident.id}
                      className="rounded-lg border border-border bg-gray-50 p-4"
                    >
                      <div className="flex gap-4">
                        <div className="w-24 h-24 rounded-lg overflow-hidden bg-white border border-border flex-shrink-0">
                          {firstMedia ? (
                            isVideo ? (
                              <video
                                src={mediaUrl}
                                className="w-full h-full object-cover"
                                muted
                                playsInline
                                preload="metadata"
                              />
                            ) : (
                              <img
                                src={mediaUrl}
                                alt={incident.title}
                                className="w-full h-full object-cover"
                              />
                            )
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-100">
                              <ImageIcon className="h-6 w-6 text-gray-400" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h3 className="font-semibold text-foreground">
                              {incident.title}
                            </h3>
                            <Badge
                              variant="outline"
                              className={getStatusBadgeClass(incident.status)}
                            >
                              {incident.status.replace("_", " ")}
                            </Badge>
                          </div>

                          <div className="text-sm text-muted-foreground space-y-1">
                            <p>
                              <span className="font-medium text-foreground">
                                Category:
                              </span>{" "}
                              {incident.category.name}
                            </p>
                            <p>
                              <span className="font-medium text-foreground">
                                Building:
                              </span>{" "}
                              {incident.building.code
                                ? `${incident.building.name} (${incident.building.code})`
                                : incident.building.name}
                            </p>
                            <p>
                              <span className="font-medium text-foreground">
                                Location Detail:
                              </span>{" "}
                              {incident.locationDetail}
                            </p>
                            <p>
                              <span className="font-medium text-foreground">
                                Reported:
                              </span>{" "}
                              {new Date(incident.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-lg border border-border bg-gray-50 p-4 text-muted-foreground">
                  No similar reports were returned.
                </div>
              )}
            </div>

            {(!storedData.mediaFiles || storedData.mediaFiles.length === 0) && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 mb-6">
                <p className="text-sm text-amber-800">
                  Your uploaded media could not be preserved in this session. Go
                  back to the form and re-attach it before submitting if you
                  want it included.
                </p>
              </div>
            )}

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 mb-6">
              <p className="text-sm text-amber-800">
                You cannot open these reports individually here. This page is
                only for reviewing possible duplicates before you decide whether
                to continue.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="outline" onClick={handleGoBack}>
                Go Back and Edit
              </Button>

              <Button
                className="bg-primary hover:bg-primary/90 text-white"
                onClick={handleSubmitAnyway}
                disabled={createIncident.isPending}
              >
                {createIncident.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Anyway"
                )}
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default DuplicateReview;
