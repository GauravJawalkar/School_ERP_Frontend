import { Suspense } from "react";
import { CollectFeesPage } from "@/modules/finance";

export default function FeesCollectRoute() {
    return (
        <Suspense fallback={<div className="p-8 text-xs text-black/50">Loading fee collection...</div>}>
            <CollectFeesPage />
        </Suspense>
    );
}
