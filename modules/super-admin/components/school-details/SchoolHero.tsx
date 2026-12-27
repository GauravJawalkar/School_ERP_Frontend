"use client"
import { Loader2, PenTool, Share2, ShieldBan, ShieldCheck, UserStar } from "lucide-react"
import Image from "next/image"
import Link from "next/link";
import { useState } from "react";
import { ApiClient } from "@/interceptors/ApiClient";
import { BASE_URL } from "@/constants/constants";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { schoolHeroProps } from "@/interfaces/interface";
import toast from "react-hot-toast";
import AddAdminModal from "../drawers/AddAdminModal";
import { DataTableStatusBadge } from "@/shared_components/Commons/DataTable/DataTableStatusBadge";
import {
  formatSubscriptionDate,
  getSchoolStatusMeta,
  getSubscriptionStatusMeta
} from "../../lib/subscription.utils";

const STATUS_CONFIG = {
  ACTIVE: { label: 'Suspend', icon: ShieldBan, next: 'SUSPENDED', className: 'text-red-500 border-red-200 hover:bg-red-50' },
  SUSPENDED: { label: 'Activate', icon: ShieldCheck, next: 'ACTIVE', className: 'text-green-600 border-green-200 hover:bg-green-50' },
  INACTIVE: { label: 'Activate', icon: ShieldCheck, next: 'ACTIVE', className: 'text-green-600 border-green-200 hover:bg-green-50' },
} as const

const STATUS_DOT: Record<string, string> = {
  ACTIVE: 'bg-green-500',
  INACTIVE: 'bg-red-500',
  SUSPENDED: 'bg-orange-500',
  PENDING_APPROVAL: 'bg-gray-500',
}

export function SchoolHero({ data }: { data: schoolHeroProps }) {
  const queryClient = useQueryClient();
  const [openModal, setOpenModal] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState({
    schoolId: 0,
    schoolName: '',
    schoolEmail: '',
  });

  const openAddAdminModal = (data: schoolHeroProps) => {
    setSelectedSchool({
      schoolId: data.id,
      schoolName: data.name,
      schoolEmail: data?.email || '',
    })
    setOpenModal(true);
  }

  const closeAddAdminModal = () => {
    setOpenModal(false);
    setSelectedSchool({ schoolName: '', schoolId: 0, schoolEmail: '' });
  }

  const getInitials = (name: string) => {
    return name
      ?.trim()
      .split(/\s+/)
      .map(word => word[0])
      .join('')
      .toUpperCase();
  };

  const updateSchoolStatusMutation = useMutation({
    mutationFn: (nextStatus: string) =>
      ApiClient.patch(`${BASE_URL}/institute/${data.slug}/status`, { status: nextStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schoolDetails'] });
      toast.success('School status updated');
    }
  })

  const statusConfig = STATUS_CONFIG[data.status as keyof typeof STATUS_CONFIG]
  const StatusIcon = statusConfig?.icon
  const schoolStatusMeta = getSchoolStatusMeta(data?.status)
  const subscriptionMeta = getSubscriptionStatusMeta(data?.subscription?.status)

  return (
    <div>
      <div className="bg-gray-100/70 rounded-lg h-42 w-full relative">
        <div className="flex flex-wrap items-start justify-between gap-2 py-2.5 px-3">
          <div className="text-xs font-medium border px-2.5 py-1 rounded-full border-light-border bg-white text-black/75 tabular-nums">
            <span>Estd. {data?.establishedIn || "—"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-white border border-light-border rounded-full pl-2.5 pr-1 py-0.5">
              <span className="text-black/45">School:</span>
              <DataTableStatusBadge
                status={schoolStatusMeta.label}
                variant={schoolStatusMeta.variant}
              />
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-white border border-light-border rounded-full pl-2.5 pr-1 py-0.5">
              <span className="text-black/45">
                {data?.subscription?.planName ? `${data.subscription.planName}:` : "Sub:"}
              </span>
              <DataTableStatusBadge
                status={subscriptionMeta.label}
                variant={subscriptionMeta.variant}
              />
              {data?.subscription?.endDate && (
                <span className="text-[10px] text-black/50 pr-1.5 tabular-nums">
                  till {formatSubscriptionDate(data.subscription.endDate)}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="absolute -bottom-1/5 left-5">
          {data?.logo
            ? <Image alt="school-logo" src={data?.logo} className="h-18 w-18 ring ring-light-border rounded-lg object-contain" height={2000} width={2000} />
            : <h1 className="h-18 w-18 ring ring-light-border rounded-lg flex items-center justify-center text-lg font-semibold tracking-widest bg-white">{getInitials(data?.name)}</h1>
          }
        </div>
      </div>

      <div className="mt-12 px-5">
        <div>
          <h1 className="text-xl text-black font-semibold">{data?.name}</h1>
          <div className="flex items-center gap-1 my-0.5">
            <p className="text-sm text-black/50">Since {data?.establishedIn},</p>
            <p className="text-sm text-black/50">{data?.location}.</p>
          </div>
          <p className="text-sm text-black/50 my-0.5">Affiliation No : {data?.affiliationNo}</p>
        </div>

        {Array.isArray(data?.tags) && data.tags.length > 0 && (
          <div className="py-2 text-xs flex items-center gap-2">
            {data.tags.map((tag, index) => (
              <h1 key={index} className="px-2.5 py-1 bg-gray-50 ring ring-light-border rounded-full text-black/50 flex items-center gap-2">
                # {tag}
              </h1>
            ))}
          </div>
        )}

        <div className="py-2 flex items-center gap-2">
          <Link href={`/schools/edit/${data?.slug}`} className="text-sm rounded-md py-1.5 px-3 flex items-center gap-1 border border-light-border text-black/90 hover:bg-gray-100 transition cursor-pointer">
            <PenTool className="h-4 w-4 text-black/70" />
            Edit Profile
          </Link>

          {statusConfig && (
            <button
              onClick={() => updateSchoolStatusMutation.mutate(statusConfig.next)}
              disabled={updateSchoolStatusMutation.isPending}
              className={`text-sm rounded-md py-1.5 px-3 flex items-center gap-1 border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${statusConfig.className}`}>
              {updateSchoolStatusMutation.isPending
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <StatusIcon className="h-4 w-4" />
              }
              {statusConfig.label}
            </button>
          )}

          <button onClick={() => openAddAdminModal(data)} className="text-sm rounded-md py-1.5 px-3 flex items-center gap-1 border border-light-border text-black/90 hover:bg-gray-100 transition cursor-pointer">
            <UserStar className="h-4 w-4 text-black/70" />
            Add Admin
          </button>

          <button className="text-sm rounded-md py-1.5 px-3 flex items-center gap-1 border border-light-border text-black/90 hover:bg-gray-100 transition cursor-pointer">
            <Share2 className="h-4 w-4 text-black/70" />
            Share
          </button>
        </div>
      </div>

      {openModal && (
        <AddAdminModal isOpen={openModal} school={selectedSchool} onClose={closeAddAdminModal} />
      )}
    </div>
  )
}

export default SchoolHero;
