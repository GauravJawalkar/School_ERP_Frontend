"use client"

import ErrorFallback from "@/shared_components/Commons/Errors/ErrorFallback";
import { BASE_URL } from "@/constants/constants";
import { ApiClient } from "@/interceptors/ApiClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { normalizeSaaSPlans, NormalizedSaaSPlan } from "../lib/subscription.utils";
import SchoolHero from "../components/school-details/SchoolHero";
import SchoolStats from "../components/school-details/SchoolStats";
import SchoolAdminsSection from "../components/school-details/SchoolAdminsSection";
import SchoolSubscriptionSection from "../components/school-details/SchoolSubscriptionSection";
import SchoolAcademicsSection from "../components/school-details/SchoolAcademicsSection";
import SchoolHeroSkeleton from "@/shared_components/Commons/Skeletons/SchoolHeroSkeleton";
import SchoolStatsSkeleton from "@/shared_components/Commons/Skeletons/SchoolStatsSkeleton";
import React from "react";

export function SchoolDetails({ schoolSlug }: { schoolSlug: string }) {
  const queryClient = useQueryClient();

  const getSchoolDetails = async () => {
    const response = await ApiClient.get(`${BASE_URL}/institute/${schoolSlug}`);
    return response.data.data;
  }

  const { data: schoolDetailsData = null, isError, isSuccess, refetch, isLoading } = useQuery({
    queryFn: getSchoolDetails,
    queryKey: ['schoolDetails', schoolSlug],
    refetchOnWindowFocus: false,
  });

  const { data: plans = [] } = useQuery<NormalizedSaaSPlan[]>({
    queryKey: ["getSaaSPlans"],
    queryFn: async () => {
      const response = await ApiClient.get(`${BASE_URL}/saas/plans`);
      return normalizeSaaSPlans(response.data?.data ?? response.data);
    },
    refetchOnWindowFocus: false,
  });

  const assignSubscriptionMutation = useMutation({
    mutationFn: async (payload: {
      instituteId: number;
      planId: number;
      priceId: number;
      billingPeriod: string;
      amount: number;
      paymentGateway: string;
      gatewayTransactionId: string;
    }) => {
      const res = await ApiClient.post(`${BASE_URL}/saas/subscriptions/assign`, payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success("Subscription updated & activated!");
      queryClient.invalidateQueries({ queryKey: ["schoolDetails", schoolSlug] });
      queryClient.invalidateQueries({ queryKey: ["getAllSchools"] });
      queryClient.invalidateQueries({ queryKey: ["getAllContracts"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update subscription.");
      throw err;
    }
  });

  if (isError) {
    return <ErrorFallback refetch={refetch} title="" />
  }

  if (isLoading || !isSuccess || !schoolDetailsData) {
    return (
      <React.Fragment>
        <SchoolHeroSkeleton />
        <SchoolStatsSkeleton />
      </React.Fragment>
    )
  }

  const heroData = {
    id: schoolDetailsData?.id,
    email: schoolDetailsData?.contactInfo?.emails?.primary,
    status: schoolDetailsData?.status,
    tags: schoolDetailsData?.additionalInfo?.tags,
    logo: schoolDetailsData?.logoUrl,
    name: schoolDetailsData?.schoolName,
    establishedIn: schoolDetailsData?.additionalInfo?.establishedYear,
    location: schoolDetailsData?.address,
    affiliationNo: schoolDetailsData?.affiliationNumber,
    classes: schoolDetailsData?.classes,
    slug: schoolDetailsData?.slug,
    subscription: schoolDetailsData?.subscription || null,
  }

  const schoolStatsData = {
    id: schoolDetailsData?.id,
    slug: schoolDetailsData?.slug,
    foundedIn: schoolDetailsData?.additionalInfo?.establishedYear,
    founder: schoolDetailsData?.additionalInfo?.founderName,
    students: schoolDetailsData?.totalStudents,
    boards: schoolDetailsData?.additionalInfo?.boardsAffiliated,
    staff: schoolDetailsData?.staff?.length,
    classes: schoolDetailsData?.classes?.length,
    admins: schoolDetailsData?.admins?.length,
  }

  return (
    <section className="space-y-6">
      <SchoolHero data={heroData} />
      <SchoolStats stats={schoolStatsData} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <SchoolAdminsSection
            schoolId={schoolDetailsData?.id}
            schoolName={schoolDetailsData?.schoolName}
            schoolEmail={schoolDetailsData?.contactInfo?.emails?.primary || ''}
            schoolSlug={schoolSlug}
          />
          <SchoolSubscriptionSection
            schoolId={schoolDetailsData?.id}
            schoolName={schoolDetailsData?.schoolName}
            schoolSlug={schoolSlug}
            totalStudents={Number(schoolDetailsData?.totalStudents || 0)}
            totalStaff={schoolDetailsData?.staff?.length || 0}
            schoolStatus={schoolDetailsData?.status}
            subscription={schoolDetailsData?.subscription || null}
            payments={schoolDetailsData?.subscriptionPayments || []}
            plans={plans}
            onAssignSubscription={(payload) =>
              assignSubscriptionMutation.mutateAsync(payload)
            }
          />
        </div>

        <div>
          <SchoolAcademicsSection data={schoolDetailsData} />
        </div>
      </div>
    </section>
  )
}

export default SchoolDetails;
