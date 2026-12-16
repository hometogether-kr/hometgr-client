"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { z } from "zod";

import {
  fetchManagedRoom,
  hostRoomDetailSchema,
  hostRoomQueryKeys,
  type ManagedRoom,
} from "@/domains/listing-draft";
import {
  createListingSaver,
  createRestorableListing,
  EDIT_MENUS,
  type EditMenuId,
  type EditorRoom,
  hasListingChanges,
  type ListingEditReceiptScope,
  type ListingEditSnapshot,
  ListingRevisionComplete,
  ListingVisibilityToggle,
  saveListingEditReceipt,
} from "@/features/manage-listing";
import { MIN_LISTING_PHOTOS, parseKrwAmount, parseStayMonths } from "@/features/save-listing-draft";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { TextField } from "@/shared/ui/text-field";
import { useToast } from "@/shared/ui/toast";
import {
  ListingStep1Page,
  ListingStep2Page,
  ListingStep3Page,
  ListingStep4Page,
  ListingStep5Page,
  ListingStep6Page,
  ListingStep7Page,
  ListingStep8Page,
  ListingStep9Page,
  type ListingStepLayoutProps,
} from "@/widgets/listing-step-layout";

import { buildEditSnapshot, createEditorValues, type EditorValues } from "../model/editor-values";

import styles from "./listing-editor.module.css";

interface EditLayoutState {
  dirty: boolean;
  saved: boolean;
  pending: boolean;
  canSave: boolean;
  locked: boolean;
  isLastMenu: boolean;
  onReset: () => void;
  listHref: string;
}
const EditLayoutContext = createContext<EditLayoutState | null>(null);

/** 폼의 기존 유효성 검사를 통과한 뒤에만 저장 또는 다음 메뉴로 이동합니다. */
function EditFormLayout({ step, title, description, children, onNext }: ListingStepLayoutProps) {
  const state = useContext(EditLayoutContext);
  if (!state) return null;
  return (
    <section
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-8 rounded-[28px] bg-white p-5 md:p-8",
        styles.form,
      )}
      data-step={step}
    >
      <div className="flex flex-col gap-3">
        <p className="text-base leading-[1.5] font-medium text-grayscale-500">
          {({ 2: "장소 기본 정보", 3: "상세 정보", 9: "방 설명 작성" } as Record<number, string>)[
            step
          ] ?? EDIT_MENUS.find((menu) => menu.step === step)?.label}
        </p>
        <div className="flex flex-col gap-9">
          <div className="flex flex-col gap-2.5">
            <h2 className="text-[24px] leading-[1.3] font-semibold tracking-[-.28px] text-grayscale-900 md:text-[28px]">
              {title}
            </h2>
            {description && (
              <p className="text-base leading-[1.4] font-medium tracking-[-.18px] text-grayscale-600 md:text-lg">
                {description}
              </p>
            )}
          </div>
          <fieldset
            disabled={state.pending || state.saved || state.locked}
            inert={state.saved || state.locked}
            className="min-w-0"
          >
            {children}
          </fieldset>
        </div>
      </div>
      <div className="flex min-h-12 flex-wrap items-end justify-between gap-4">
        <p aria-live="polite" className="text-base leading-[1.5] text-primary-400">
          {state.dirty ? "수정사항이 있습니다" : ""}
        </p>
        <div className="ml-auto flex flex-wrap items-end gap-3">
          {state.dirty ? (
            <BtnCta variant="stroke" onClick={state.onReset} disabled={state.pending}>
              되돌리기
            </BtnCta>
          ) : state.saved && state.isLastMenu ? (
            <Link
              href={state.listHref}
              className="flex h-12 items-center justify-center rounded-xl border border-grayscale-300 px-6 text-sm font-semibold text-grayscale-600"
            >
              목록으로 돌아가기
            </Link>
          ) : null}
          <div className="relative pt-0">
            {state.dirty && state.isLastMenu && (
              <div className="absolute right-0 bottom-[58px] flex h-8 w-[204px] items-center justify-center text-sm font-bold text-primary-600">
                <Image
                  src="/images/listing-management/review-tooltip.svg"
                  width={204}
                  height={44}
                  alt=""
                  className="absolute top-0"
                />
                <span className="relative">저장하면 바로 반영돼요</span>
              </div>
            )}
            <BtnCta
              className={cn(
                "w-[196px]",
                state.saved && state.isLastMenu && "disabled:bg-primary-500 disabled:text-white",
              )}
              disabled={
                state.pending ||
                (state.isLastMenu && (state.saved || !state.dirty || !state.canSave))
              }
              loading={state.pending}
              onClick={onNext}
            >
              {state.isLastMenu ? (state.saved ? "저장됨" : "수정사항 저장") : "다음으로"}
            </BtnCta>
          </div>
        </div>
      </div>
    </section>
  );
}

interface ListingEditorProps {
  room: EditorRoom;
  management?: ManagedRoom;
  onSave?: (snapshot: ListingEditSnapshot) => Promise<ManagedRoom>;
  menu: EditMenuId;
  onMenuChange: (menu: EditMenuId) => void;
  listHref?: string;
  initiallySaved?: boolean;
  receiptScope?: ListingEditReceiptScope;
}

export function ListingEditor({
  room,
  management,
  onSave,
  menu,
  onMenuChange,
  listHref = ROUTES.listing.manage,
  initiallySaved = false,
  receiptScope = "host",
}: ListingEditorProps) {
  const [version, setVersion] = useState(management?.version);
  const [baseline, setBaseline] = useState(() => createEditorValues(room));
  const [values, setValues] = useState(baseline);
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(initiallySaved);
  const [complete, setComplete] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(values.title);
  const localUrls = useRef(new Set<string>());
  const localFiles = useRef(new Map<string, File>());
  const { showToast } = useToast();
  const dirty = hasListingChanges(baseline, values);
  const canSave = !editingTitle && (!!onSave || receiptScope === "preview");
  const locks = management?.protection.lockedFieldPaths ?? [];
  const visibilityAllowed =
    management?.actions.changeVisibility.allowed &&
    (baseline.isPublic ||
      management.roomStatus === "published" ||
      management.registrationContractVersion !== 2);
  const lockedMenu = locks.includes("content." + menu);
  const activeIndex = EDIT_MENUS.findIndex((item) => item.id === menu);
  const isLastMenu = activeIndex === EDIT_MENUS.length - 1;
  const photo = values.photos[0];

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    const urls = localUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  function update<K extends keyof EditorValues>(field: K, value: EditorValues[K]) {
    if (saved || pending) return;
    for (const path of locks) {
      const [, section, key] = path.split(".");
      if (section !== field) continue;
      const read = (v: EditorValues[K]) =>
        key && v && typeof v === "object" ? Reflect.get(v, key) : v;
      if (hasListingChanges(read(baseline[field]), read(value))) {
        showToast("신청 또는 계약과 관련된 항목은 변경할 수 없어요.", { variant: "error" });
        setRevision((current) => current + 1);
        return;
      }
    }
    setValues({ ...values, [field]: value });
    setSaved(false);
  }
  const nextMenu = () => {
    const next = EDIT_MENUS[activeIndex + 1];
    if (next) onMenuChange(next.id);
    else window.location.assign(listHref);
  };
  const reset = () => {
    setValues(baseline);
    setTitleInput(baseline.title);
    setRevision(revision + 1);
    setSaved(false);
  };
  const save = async () => {
    if (pending || saved || !dirty || !isLastMenu || !canSave) return;
    if (values.photos.length < MIN_LISTING_PHOTOS) {
      showToast(`사진을 ${MIN_LISTING_PHOTOS}장 이상 등록해주세요.`, { variant: "error" });
      onMenuChange("photos");
      return;
    }
    setPending(true);
    try {
      const snapshot = {
        ...buildEditSnapshot(room, values),
        newPhotos: values.photos.flatMap((photo) => {
          const file = localFiles.current.get(photo.id);
          return file ? [{ id: photo.id, file }] : [];
        }),
      };
      if (!z.string().trim().min(1).max(255).safeParse(snapshot.title).success) {
        showToast("입력값을 다시 확인해주세요.", { variant: "error" });
        return;
      }
      let result: EditorRoom;
      if (onSave) {
        if (version !== management?.version)
          throw new Error("매물이 변경됐어요. 입력한 내용을 확인하고 새로고침해주세요.");
        const updated = await onSave(snapshot);
        setVersion(updated.version);
        result = updated;
        for (const url of localUrls.current) URL.revokeObjectURL(url);
        localUrls.current.clear();
        localFiles.current.clear();
      } else {
        const restored = await createRestorableListing(
          hostRoomDetailSchema.parse({ ...room, ...snapshot }),
          localFiles.current,
        );
        const receipt = saveListingEditReceipt(receiptScope, restored);
        const search = new URLSearchParams(window.location.search);
        search.set("saved", receipt.id);
        window.history.replaceState(null, "", `?${search.toString()}`);
        result = receipt.room;
      }
      const savedValues = createEditorValues(result);
      setBaseline(savedValues);
      setValues(savedValues);
      setTitleInput(savedValues.title);
      setRevision((current) => current + 1);
      setSaved(true);
      setComplete(true);
    } catch (error) {
      showToast(
        error instanceof z.ZodError
          ? "필수항목을 모두 입력해주세요."
          : error instanceof Error
            ? error.message
            : "잠시 후 다시 시도해주세요.",
        { variant: "error" },
      );
    } finally {
      setPending(false);
    }
  };
  const handleValidated = () => {
    if (isLastMenu) {
      if (dirty) void save();
      return;
    }
    nextMenu();
  };
  const shared = { Layout: EditFormLayout, isSaving: pending, presentation: "management" as const };
  const forms = {
    registrant: (
      <ListingStep1Page
        {...shared}
        initialRelationship={values.registrant}
        onChange={(value) => update("registrant", value)}
        onNext={handleValidated}
      />
    ),
    location: (
      <ListingStep2Page
        {...shared}
        initialValues={values.location}
        onChange={(value) => update("location", value)}
        onNext={handleValidated}
      />
    ),
    household: (
      <ListingStep3Page
        {...shared}
        initialValues={values.household}
        onChange={(value) => update("household", value)}
        onNext={handleValidated}
      />
    ),
    privateSpace: (
      <ListingStep4Page
        {...shared}
        initialValues={values.privateSpace}
        onChange={(value) => update("privateSpace", value)}
        onNext={handleValidated}
      />
    ),
    commonFacilities: (
      <ListingStep5Page
        {...shared}
        initialValues={values.commonFacilities}
        onChange={(value) => update("commonFacilities", value)}
        onNext={handleValidated}
      />
    ),
    preferences: (
      <ListingStep6Page
        {...shared}
        initialValues={values.preferences}
        onChange={(value) => update("preferences", value)}
        onNext={handleValidated}
      />
    ),
    pricing: (
      <ListingStep7Page
        {...shared}
        initialValues={values.pricing}
        onChange={(value) => update("pricing", value)}
        parseAmount={parseKrwAmount}
        parsePeriod={parseStayMonths}
        onNext={handleValidated}
      />
    ),
    descriptions: (
      <ListingStep9Page
        {...shared}
        initialValues={values.descriptions}
        onChange={(value) => update("descriptions", value)}
        onNext={handleValidated}
      />
    ),
    photos: (
      <ListingStep8Page
        {...shared}
        photos={values.photos.map((p) => ({ id: p.id, url: p.readUrl }))}
        onNext={handleValidated}
        onChange={(ids) =>
          update(
            "photos",
            ids.flatMap((id) => {
              const p = values.photos.find((p) => p.id === id);
              return p ? [p] : [];
            }),
          )
        }
        onDeletePhoto={(id) =>
          update(
            "photos",
            values.photos.filter((p) => p.id !== id),
          )
        }
        onAddFiles={(files) => {
          const photos = files.map((file) => {
            const url = URL.createObjectURL(file);
            localUrls.current.add(url);
            return {
              id: crypto.randomUUID(),
              readUrl: url,
              displayOrder: 0,
              isRepresentative: false,
              mimeType: file.type,
              byteSize: file.size,
              originalFilename: file.name,
              readUrlExpiresAt: "",
            };
          });
          photos.forEach((photo, index) => localFiles.current.set(photo.id, files[index]));
          const parsed = z
            .array(
              z.object({
                id: z.uuid(),
                readUrl: z.string(),
                displayOrder: z.number(),
                isRepresentative: z.boolean(),
                mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
                byteSize: z.number(),
                originalFilename: z.string(),
                readUrlExpiresAt: z.string(),
              }),
            )
            .safeParse(photos);
          if (parsed.success) update("photos", [...values.photos, ...parsed.data]);
        }}
      />
    ),
  };
  return (
    <>
      <div className="mb-8 flex flex-col gap-2 pl-[14px]">
        <p className="text-sm leading-[11px] font-semibold text-[#76777d]">
          {room.data.location?.addressRegion || room.data.location?.approximateLocation}
        </p>
        <div className="flex min-h-[50px] flex-wrap items-center gap-3">
          {editingTitle ? (
            <>
              <TextField
                aria-label="매물 제목"
                value={titleInput}
                maxLength={255}
                onChange={(event) => setTitleInput(event.target.value)}
                className="max-w-[500px]"
              />
              <BtnCta
                size="xs"
                variant="stroke"
                onClick={() => {
                  setEditingTitle(false);
                  setTitleInput(values.title);
                }}
              >
                취소
              </BtnCta>
              <BtnCta
                size="xs"
                variant="stroke"
                disabled={!titleInput.trim()}
                onClick={() => {
                  update("title", titleInput.trim());
                  setEditingTitle(false);
                }}
              >
                수정 완료
              </BtnCta>
            </>
          ) : (
            <>
              <h1 className="text-[28px] leading-[1.4] font-semibold tracking-[-1.8px] text-black md:text-4xl">
                {values.title}
              </h1>
              <button
                type="button"
                aria-label="매물 제목 수정"
                disabled={saved || pending}
                onClick={() => setEditingTitle(true)}
                className="flex size-9 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary-500"
              >
                <Image src="/images/listing-management/edit.svg" width={24} height={24} alt="" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col items-start gap-6 md:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-4 md:w-[215px]">
          <button
            type="button"
            disabled={pending}
            onClick={() => onMenuChange("photos")}
            aria-label="사진 업로드"
            aria-current={menu === "photos" ? "step" : undefined}
            className={cn(
              "relative hidden h-[201px] w-[215px] rounded-[28px] bg-grayscale-100 md:block",
              menu === "photos" && "outline-2 outline-primary-500",
            )}
          >
            {photo && (
              <Image
                src={photo.readUrl}
                alt=""
                width={215}
                height={201}
                unoptimized
                className="h-[201px] w-[215px] rounded-[28px] object-cover"
              />
            )}
            {menu === "photos" && (
              <Image
                src="/images/listing-management/menu-chevron.svg"
                width={10}
                height={10}
                alt=""
                className="absolute top-1/2 -right-5"
              />
            )}
          </button>
          <nav
            aria-label="수정 메뉴"
            className="flex w-full gap-2 overflow-x-auto rounded-[28px] bg-white px-3 py-4 md:flex-col md:gap-[11px]"
          >
            {EDIT_MENUS.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-current={menu === item.id ? "step" : undefined}
                disabled={pending}
                onClick={() => onMenuChange(item.id)}
                className={cn(
                  "flex shrink-0 items-center justify-between gap-2 rounded-xl px-4 py-[13px] text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary-500 md:w-full",
                  item.id === "photos" ? "md:hidden" : "",
                  menu === item.id && "bg-grayscale-70",
                )}
              >
                <span className="flex flex-col gap-[10px]">
                  <span className="leading-[10px] text-grayscale-900">{item.label}</span>
                  {"description" in item && (
                    <span className="hidden leading-[1.4] text-grayscale-600 md:block">
                      {item.description}
                    </span>
                  )}
                </span>
                {menu === item.id && (
                  <Image
                    src="/images/listing-management/menu-chevron.svg"
                    width={10}
                    height={10}
                    alt=""
                  />
                )}
              </button>
            ))}
          </nav>
        </aside>
        <EditLayoutContext
          value={{
            dirty,
            saved,
            pending,
            canSave,
            locked: lockedMenu,
            isLastMenu,
            onReset: reset,
            listHref,
          }}
        >
          <div key={`${menu}-${revision}`} className="w-full min-w-0 flex-1">
            {management && isLastMenu && (
              <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl bg-white p-5">
                <div>
                  <p className="font-semibold">매물 공개 설정</p>
                  <p className="text-sm text-grayscale-600">
                    {visibilityAllowed
                      ? "수정사항을 저장하면 함께 반영돼요."
                      : "현재 공개 설정을 변경할 수 없어요."}
                  </p>
                </div>
                <ListingVisibilityToggle
                  isPublic={values.isPublic}
                  disabled={saved || pending || !visibilityAllowed}
                  onToggle={() => update("isPublic", !values.isPublic)}
                />
              </div>
            )}
            {management?.protection.warnings.map((w) => (
              <p key={w} className="mb-3 text-sm">
                {w}
              </p>
            ))}
            {locks.some((path) => path.split(".")[1] === menu) && (
              <p className="mb-3 text-sm" role="status">
                {lockedMenu ? "이 단계는" : "일부 항목은"} 신청 또는 계약이 진행 중이라 수정할 수
                없어요.
              </p>
            )}
            {forms[menu]}
          </div>
        </EditLayoutContext>
      </div>
      <ListingRevisionComplete
        open={complete}
        onClose={() => {
          setComplete(false);
          setSaved(false);
        }}
        onContinue={() => {
          setComplete(false);
          setSaved(false);
          setRevision((current) => current + 1);
          const search = new URLSearchParams(window.location.search);
          search.delete("saved");
          window.history.replaceState(null, "", `?${search.toString()}`);
        }}
        onReturn={() => {
          window.location.assign(listHref);
        }}
      />
    </>
  );
}

export function ConnectedListingEditor({ roomId }: { roomId: string }) {
  const queryClient = useQueryClient();
  const [save] = useState(createListingSaver);
  const key = [...hostRoomQueryKeys.detail(roomId), "management"];
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchManagedRoom(roomId, signal),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const params = useSearchParams();
  const router = useRouter();
  const menu = z
    .enum(EDIT_MENUS.map((item) => item.id))
    .catch("photos")
    .parse(params.get("menu") ?? undefined);
  if (query.isPending)
    return <div className="h-[674px] animate-pulse rounded-[28px] bg-white" aria-busy="true" />;
  if (query.isError)
    return (
      <p role="alert">
        {query.error.message}{" "}
        <button type="button" onClick={() => void query.refetch()}>
          다시 시도
        </button>
      </p>
    );
  return (
    <ListingEditor
      key={roomId}
      room={query.data}
      management={query.data}
      onSave={async (snapshot) => {
        const updated = await save(query.data, snapshot);
        queryClient.setQueryData(key, updated);
        void queryClient.invalidateQueries({ queryKey: hostRoomQueryKeys.list() });
        void queryClient.invalidateQueries({
          queryKey: hostRoomQueryKeys.detail(roomId),
          exact: true,
        });
        return updated;
      }}
      menu={menu}
      onMenuChange={(next) => {
        const search = new URLSearchParams(params.toString());
        search.set("menu", next);
        router.replace(`${ROUTES.listing.edit(roomId)}?${search.toString()}`, { scroll: false });
      }}
    />
  );
}
