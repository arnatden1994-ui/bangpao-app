import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Save,
  Plus,
  Trash2,
  Calculator,
  FileText,
  Building2,
  Users,
  Calendar,
  Layers,
  Sparkles,
  Info,
  DollarSign,
  Copy,
  ChevronDown,
  ChevronUp,
  Coins,
  Upload,
  FileSpreadsheet,
} from 'lucide-react';
import {
  NhsoProject,
  NhsoFundBudgetLine,
  NhsoFundSettings,
  NHSO_FUND_CATEGORIES,
  NhsoActivityGroup,
} from '../types/index.ts';
import {
  generateSmartNhsoProjectDraft,
  generateSmartContextActivityGroup,
  generateNhsoDraftWithFreeGemini,
  analyzeUploadedProjectFileWithAi,
  auditNhsoProjectQuality,
  recommendNhsoCategory,
  getStoredFreeGeminiKey,
  saveStoredFreeGeminiKey,
} from '../utils/nhsoAiAssistant.ts';

interface NhsoProjectBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (project: NhsoProject) => void;
  initialProject?: NhsoProject | null;
  settings: NhsoFundSettings;
  existingProjects?: NhsoProject[];
}

const PRESET_ORGS = [
  'กองสาธารณสุขและสิ่งแวดล้อม',
  'กองการศึกษา ศาสนาและวัฒนธรรม',
  'รพ.สต.บางเป้า',
  'โรงพยาบาลกันตัง',
  'ชมรมผู้สูงอายุตำบลบางเป้า',
  'ชมรมผู้สูงอายุโรงพยาบาลกันตัง',
  'ชมรม อสม. ม.1',
  'ชมรม อสม. ม.2',
  'ชมรม อสม. ม.3',
  'ชมรม อสม. ม.4',
  'ชมรม อสม. ม.5',
  'ชมรม อสม. ม.6',
  'ชมรม อสม. ม.7',
  'รร.บ้านป่าเตียว',
  'รร.วัดสีหราษฎร์ศรัทธา',
  'รร.บ้านบางเป้า',
  'ศพด.มัสยิดบ้านบางเป้า',
  'ศพด.บ้านควนทองสีห์',
  'กองทุนสวัสดิการชุมชนตำบลบางเป้า',
];

export const KNOWN_PROPOSERS = [
  { org: 'กองสาธารณสุขและสิ่งแวดล้อม', name: 'นางสาวปฐมาภรณ์  จันทร์แจ่ม', title: 'ผู้อำนวยการกองสาธารณสุขและสิ่งแวดล้อม' },
  { org: 'กองการศึกษา ศาสนาและวัฒนธรรม', name: 'นางสาวมนัสญา  ทองเรือง', title: 'นักวิชาการศึกษา รักษาราชการแทน ผู้อำนวยการกองการศึกษา' },
  { org: 'รพ.สต.บางเป้า', name: 'นางสาวธนพร  ฉีดเนียม', title: 'ผู้อำนวยการ รพ.สต.บางเป้า' },
  { org: 'โรงพยาบาลกันตัง', name: 'นายสมเกียรติ  พยุหเสนารักษ์', title: 'ผู้อำนวยการโรงพยาบาลกันตัง' },
  { org: 'ชมรมผู้สูงอายุโรงพยาบาลกันตัง', name: 'นางเพียงใจ  ปานาพุฒ', title: 'ประธานชมรมผู้สูงอายุโรงพยาบาลกันตัง' },
  { org: 'ชมรมผู้สูงอายุตำบลบางเป้า', name: 'นางสมจิตต์  แก้วมณี', title: 'ประธานชมรมผู้สูงอายุตำบลบางเป้า' },
  { org: 'ชมรม อสม. ม.1', name: 'นางดวงพร  ฤทธิพรพันธ์', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 1' },
  { org: 'ชมรม อสม. ม.2', name: 'นางมาลี  โสะเด็น', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 2' },
  { org: 'ชมรม อสม. ม.3', name: 'นายสมพงษ์  หมาดเทียน', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 3' },
  { org: 'ชมรม อสม. ม.4', name: 'นางสาวยาจาใจ อ่อนไหว', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 4' },
  { org: 'ชมรม อสม. ม.5', name: 'นางสาววรรณี  จิตรพงษ์', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 5' },
  { org: 'ชมรม อสม. ม.6', name: 'นางสาวชุลี ช่องสมบัติ', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 6' },
  { org: 'ชมรม อสม. ม.7', name: 'นางศรีพรรณ  ชาตรีวงศ์', title: 'ประธานชมรมอาสาสมัครสาธารณสุขประจำหมู่บ้าน หมู่ที่ 7' },
  { org: 'รร.บ้านป่าเตียว', name: 'นายธีระพงษ์  ปานทอง', title: 'ผู้อำนวยการโรงเรียนบ้านป่าเตียว' },
  { org: 'รร.วัดสีหราษฎร์ศรัทธา', name: 'นายฉลอง  ภักดี', title: 'ผู้อำนวยการโรงเรียนวัดสีหราษฎร์ศรัทธา' },
  { org: 'รร.บ้านบางเป้า', name: 'นายฉัตรชัย  จันทโท', title: 'ผู้อำนวยการโรงเรียนบ้านบางเป้า' },
  { org: 'ศพด.มัสยิดบ้านบางเป้า', name: 'นางสาวอามนะ  ไขสระ', title: 'รักษาการหัวหน้า ศพด.มัสยิดบ้านบางเป้า' },
  { org: 'ศพด.บ้านควนทองสีห์', name: 'นางสาววณิชา ผดุงกิจอนันต์', title: 'ครู ศพด.บ้านควนทองสีห์' },
  { org: 'กองทุนสวัสดิการชุมชนตำบลบางเป้า', name: 'นางสาวศศิธร เกลือกลิ่น', title: 'ประธานกองทุนสวัสดิการชุมชนเทศบาลตำบลบางเป้า' },
];

export const NhsoProjectBuilderModal: React.FC<NhsoProjectBuilderModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialProject,
  settings,
  existingProjects = [],
}) => {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);

  // Form General State
  const [fiscalYear, setFiscalYear] = useState<string>(
    initialProject?.fiscalYear || settings.fiscalYear || '2570'
  );
  const [projectCode, setProjectCode] = useState<string>(
    initialProject?.projectCode || `กองทุน-70-00${existingProjects.length + 1}`
  );
  const [projectName, setProjectName] = useState<string>(initialProject?.projectName || '');
  const [categoryNumber, setCategoryNumber] = useState<number>(initialProject?.categoryNumber || 1);
  const [selectedOrgPreset, setSelectedOrgPreset] = useState<string>(() => {
    if (!initialProject?.proposingOrg) return '';
    return PRESET_ORGS.includes(initialProject.proposingOrg)
      ? initialProject.proposingOrg
      : 'custom';
  });
  const [customOrgText, setCustomOrgText] = useState<string>(() => {
    if (!initialProject?.proposingOrg) return '';
    return PRESET_ORGS.includes(initialProject.proposingOrg) ? '' : initialProject.proposingOrg;
  });

  const effectiveOrg = selectedOrgPreset === 'custom' ? customOrgText : selectedOrgPreset;

  const [responsiblePerson, setResponsiblePerson] = useState<string>(
    initialProject?.responsiblePerson || ''
  );
  const [phone, setPhone] = useState<string>(initialProject?.phone || '');

  // Mandatory Activity Parameters (Starts BLANK for new project — user MUST fill before AI or proceeding)
  const [aiParticipants, setAiParticipants] = useState<string>('');
  const [aiObservers, setAiObservers] = useState<string>('');
  const [aiSpeakers, setAiSpeakers] = useState<number>(1);
  const [aiHours, setAiHours] = useState<string>('');
  const [aiIncludeLunch, setAiIncludeLunch] = useState<boolean>(true);
  const [aiSnackMeals, setAiSnackMeals] = useState<string>('');
  const [aiIncludeVinyl, setAiIncludeVinyl] = useState<boolean>(true);
  const [aiIncludeMaterials, setAiIncludeMaterials] = useState<boolean>(true);
  const [aiActivityCountMode, setAiActivityCountMode] = useState<'auto' | 'single' | 'two' | 'three'>('auto');
  const [aiStatusBanner, setAiStatusBanner] = useState<string | null>(null);
  const [aiValidationError, setAiValidationError] = useState<string | null>(null);
  const [showGeminiKeyBox, setShowGeminiKeyBox] = useState<boolean>(false);
  const [freeGeminiKey, setFreeGeminiKey] = useState<string>(() => getStoredFreeGeminiKey());
  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [isAnalyzingFile, setIsAnalyzingFile] = useState<boolean>(false);
  const [fileImportSummary, setFileImportSummary] = useState<string[] | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);

  // Activity Groups State (Multiple Activities support - starts BLANK for new project!)
  const [activityGroups, setActivityGroups] = useState<NhsoActivityGroup[]>(() => {
    if (initialProject?.activityGroups && initialProject.activityGroups.length > 0) {
      return initialProject.activityGroups;
    }
    return [
      {
        id: `act_${Date.now()}_1`,
        activityName: '',
        activities: initialProject?.activities || '',
        objectives: initialProject?.objectives || '',
        targetGroup: initialProject?.targetGroup || '',
        targetParticipants: initialProject?.targetParticipants || 0,
        kpi: initialProject?.kpi || '',
        location: initialProject?.location || '',
        duration: initialProject?.duration || '',
        budgetLines:
          initialProject?.budgetLines && initialProject.budgetLines.length > 0
            ? initialProject.budgetLines
            : [
                {
                  id: 'line_1_1',
                  activityCategory: '',
                  name: '',
                  quantity: 0,
                  unit: '',
                  unitPrice: 0,
                  total: 0,
                },
              ],
        subtotal: 0,
      },
    ];
  });

  // Signers State (Proposer starts blank for new project until org is selected)
  const [proposerName, setProposerName] = useState<string>(
    initialProject?.signers?.proposerName || ''
  );
  const [proposerTitle, setProposerTitle] = useState<string>(
    initialProject?.signers?.proposerTitle || ''
  );
  const [endorserName, setEndorserName] = useState<string>(
    initialProject?.signers?.endorserName || settings.defaultEndorserName
  );
  const [endorserTitle, setEndorserTitle] = useState<string>(
    initialProject?.signers?.endorserTitle || settings.defaultEndorserTitle
  );
  const [approverName, setApproverName] = useState<string>(
    initialProject?.signers?.approverName || settings.defaultApproverName
  );
  const [approverTitle, setApproverTitle] = useState<string>(
    initialProject?.signers?.approverTitle || settings.defaultApproverTitle
  );

  const [showTemplatePicker, setShowTemplatePicker] = useState(false);

  // Reset form cleanly whenever modal opens or initialProject changes
  useEffect(() => {
    if (!isOpen) return;

    if (initialProject) {
      setFiscalYear(initialProject.fiscalYear || settings.fiscalYear || '2570');
      setProjectCode(initialProject.projectCode || `กองทุน-70-00${existingProjects.length + 1}`);
      setProjectName(initialProject.projectName || '');
      setCategoryNumber(initialProject.categoryNumber || 1);

      const org = initialProject.proposingOrg || '';
      if (!org) {
        setSelectedOrgPreset('');
        setCustomOrgText('');
      } else if (PRESET_ORGS.includes(org)) {
        setSelectedOrgPreset(org);
        setCustomOrgText('');
      } else {
        setSelectedOrgPreset('custom');
        setCustomOrgText(org);
      }

      setResponsiblePerson(initialProject.responsiblePerson || '');
      setPhone(initialProject.phone || '');

      if (initialProject.activityGroups && initialProject.activityGroups.length > 0) {
        setActivityGroups(
          initialProject.activityGroups.map((g) => {
            const existingLineCat =
              (g.budgetLines || [])
                .map((l) => (l.activityCategory || '').trim())
                .find(Boolean) || '';
            const resolvedName = g.activityName?.trim() || existingLineCat || '';
            return {
              ...g,
              activityName: resolvedName,
            };
          })
        );
      } else {
        setActivityGroups([
          {
            id: `act_${Date.now()}_1`,
            activityName: '',
            activities: initialProject.activities || '',
            objectives: initialProject.objectives || '',
            targetGroup: initialProject.targetGroup || '',
            targetParticipants: initialProject.targetParticipants || 0,
            kpi: initialProject.kpi || '',
            location: initialProject.location || '',
            duration: initialProject.duration || '',
            budgetLines: initialProject.budgetLines || [],
            subtotal: initialProject.budgetRequested || 0,
          },
        ]);
      }

      setProposerName(initialProject.signers?.proposerName || '');
      setProposerTitle(initialProject.signers?.proposerTitle || '');
      setEndorserName(initialProject.signers?.endorserName || settings.defaultEndorserName);
      setEndorserTitle(initialProject.signers?.endorserTitle || settings.defaultEndorserTitle);
      setApproverName(initialProject.signers?.approverName || settings.defaultApproverName);
      setApproverTitle(initialProject.signers?.approverTitle || settings.defaultApproverTitle);
      const firstGroup =
        initialProject.activityGroups && initialProject.activityGroups[0]
          ? initialProject.activityGroups[0]
          : null;
      const lines = firstGroup ? firstGroup.budgetLines || [] : initialProject.budgetLines || [];
      const speakerLine = lines.find((l) => l.name?.includes('วิทยากร'));
      const snackLine = lines.find((l) => l.name?.includes('อาหารว่าง'));
      const lunchLine = lines.find((l) => l.name?.includes('อาหารกลางวัน'));
      const docLine = lines.find(
        (l) => l.name?.includes('เอกสาร') || l.name?.includes('วัสดุ') || l.name?.includes('ประกาศนียบัตร')
      );
      const totalMealCount =
        lunchLine?.quantity || (snackLine ? Math.round(snackLine.quantity / 2) : 0);

      // Extract participant count from targetParticipants, targetGroup text, or budget lines
      const tgText = firstGroup?.targetGroup || initialProject.targetGroup || '';
      const tgNumMatches = [...tgText.matchAll(/(\d{1,3})\s*คน/g)].map((m) => Number(m[1]));
      const inferredParticipants =
        initialProject.targetParticipants && initialProject.targetParticipants > 0
          ? initialProject.targetParticipants
          : firstGroup?.targetParticipants && firstGroup.targetParticipants > 0
          ? firstGroup.targetParticipants
          : tgNumMatches[0] ||
            docLine?.quantity ||
            (totalMealCount > 6 ? totalMealCount - 6 : totalMealCount) ||
            0;

      const inferredObs =
        tgNumMatches.length >= 2 && tgNumMatches[1] <= 30
          ? tgNumMatches[1]
          : inferredParticipants > 0 && totalMealCount >= inferredParticipants
          ? totalMealCount - inferredParticipants
          : 6;
      const inferredHours = speakerLine ? speakerLine.quantity : 5;
      const inferredSnacks =
        snackLine && totalMealCount > 0
          ? Math.max(1, Math.round(snackLine.quantity / totalMealCount))
          : snackLine
          ? 2
          : 2;

      setAiParticipants(inferredParticipants > 0 ? String(inferredParticipants) : '30');
      setAiObservers(String(inferredObs));
      setAiHours(String(inferredHours));
      setAiSnackMeals(String(inferredSnacks));
      setAiStatusBanner(null);
      setAiValidationError(null);
      setFileImportSummary(null);
      setActiveStep(1);
    } else {
      // RESET TO 100% CLEAN BLANK NEW PROJECT (All fields empty, examples shown via placeholders!)
      const targetYear = settings.fiscalYear || '2570';
      const yearCount = existingProjects.filter((p) => p.fiscalYear === targetYear).length;
      setFiscalYear(targetYear);
      setProjectCode(`กองทุน-${targetYear.slice(-2)}-00${yearCount + 1}`);
      setProjectName('');
      setCategoryNumber(1);
      setSelectedOrgPreset('');
      setCustomOrgText('');
      setResponsiblePerson('');
      setPhone('');
      setAiParticipants('');
      setAiObservers('');
      setAiHours('');
      setAiSnackMeals('');
      setAiValidationError(null);
      setFileImportSummary(null);

      setActivityGroups([
        {
          id: `act_${Date.now()}_1`,
          activityName: '',
          activities: '',
          objectives: '',
          targetGroup: '',
          targetParticipants: 0,
          kpi: '',
          location: '',
          duration: '',
          budgetLines: [
            {
              id: `line_init_1`,
              activityCategory: '',
              name: '',
              quantity: 0,
              unit: '',
              unitPrice: 0,
              total: 0,
            },
          ],
          subtotal: 0,
        },
      ]);

      setProposerName('');
      setProposerTitle('');
      setEndorserName(settings.defaultEndorserName || 'นายโชคชัย  รอดรักษา');
      setEndorserTitle(settings.defaultEndorserTitle || 'เลขานุการกองทุนฯ ทต.บางเป้า');
      setApproverName(settings.defaultApproverName || 'นายละดม  เชื้อช่วย');
      setApproverTitle(settings.defaultApproverTitle || 'ประธานกองทุนฯ ทต.บางเป้า');
      setAiStatusBanner(null);
      setActiveStep(1);
    }
  }, [isOpen, initialProject]);

  if (!isOpen) return null;

  // Calculate Grand Total across all activity groups
  const grandTotal = activityGroups.reduce((sum, g) => {
    const groupSum = (g.budgetLines || []).reduce((s, line) => s + (line.total || 0), 0);
    return sum + groupSum;
  }, 0);

  // Add new activity group (starts completely blank with example placeholders)
  const handleAddActivityGroup = () => {
    const newIdx = activityGroups.length + 1;
    const newGroup: NhsoActivityGroup = {
      id: `act_${Date.now()}_${newIdx}`,
      activityName: '',
      activities: '',
      objectives: '',
      targetGroup: '',
      targetParticipants: 0,
      kpi: '',
      location: '',
      duration: '',
      budgetLines: [
        {
          id: `line_${Date.now()}_1`,
          activityCategory: '',
          name: '',
          quantity: 0,
          unit: '',
          unitPrice: 0,
          total: 0,
        },
      ],
      subtotal: 0,
    };
    setActivityGroups([...activityGroups, newGroup]);
  };

  // Validate Step 1 core inputs before moving to Step 2
  const validateStep1Inputs = (): string | null => {
    const missing: string[] = [];
    if (!projectName.trim()) {
      missing.push('ชื่อโครงการ (แผนงาน/โครงการ)');
    }
    if (!effectiveOrg.trim()) {
      missing.push('หน่วยงานผู้ขอรับการสนับสนุนงบประมาณ');
    }
    if (missing.length > 0) {
      return `กรุณาระบุข้อมูลหลักในขั้นตอนที่ 1 ให้ครบถ้วน:\n• ${missing.join('\n• ')}`;
    }
    return null;
  };

  // Validate Step 2 inputs before moving to Step 3
  const validateStep2Inputs = (): string | null => {
    const hasAnyActivityText = activityGroups.some(
      (g) => Boolean(g.activities?.trim()) || Boolean(g.activityName?.trim())
    );
    const hasAnyBudgetLine = activityGroups.some((g) =>
      (g.budgetLines || []).some((l) => Boolean(l.name?.trim()) || (l.total || 0) > 0)
    );
    if (!hasAnyActivityText && !hasAnyBudgetLine) {
      return 'กรุณาระบุรายละเอียดกิจกรรม หรือกดปุ่ม "✨ ให้ AI ร่างครบทั้งโครงการ" ก่อนไปขั้นตอนถัดไป';
    }
    return null;
  };

  // Validate inputs before running AI (only requires Project Name; numbers use sensible defaults if left blank)
  const validateRequiredProjectInputs = (): string | null => {
    if (!projectName.trim()) {
      return 'กรุณาระบุ "ชื่อโครงการ" ในขั้นตอนที่ 1 ก่อนใช้ผู้ช่วย AI';
    }
    return null;
  };

  // Build AI parameters helper (uses smart defaults if training numbers are left blank)
  const getAiParams = () => {
    const pNum = Number(aiParticipants);
    const obsNum = Number(aiObservers);
    const hrsNum = Number(aiHours);
    const snkNum = Number(aiSnackMeals);
    return {
      projectName: projectName.trim(),
      proposingOrg: effectiveOrg.trim() || 'กองสาธารณสุขและสิ่งแวดล้อม',
      participantsCount: !isNaN(pNum) && pNum > 0 ? pNum : 30,
      observersCount: aiObservers.trim() !== '' && !isNaN(obsNum) && obsNum >= 0 ? obsNum : 6,
      speakersCount: (aiHours.trim() === '' || Number(aiHours) > 0) ? Math.max(1, aiSpeakers) : 0,
      hoursCount: aiHours.trim() !== '' && !isNaN(hrsNum) && hrsNum >= 0 ? hrsNum : 5,
      includeLunch: aiIncludeLunch,
      snackMealsCount: aiSnackMeals.trim() !== '' && !isNaN(snkNum) && snkNum >= 0 ? snkNum : 2,
      includeVinyl: aiIncludeVinyl,
      includeMaterials: aiIncludeMaterials,
      activityCountMode: aiActivityCountMode,
      fiscalYear: fiscalYear || '2570',
      settings,
    };
  };

  // 1-Click AI Full Project Draft Generator (100% Free)
  const handleRunFullAiDraft = async (goToStep2 = true) => {
    const errMsg = validateRequiredProjectInputs();
    if (errMsg) {
      setAiValidationError(errMsg);
      alert(errMsg);
      return;
    }
    setAiValidationError(null);
    setIsAiGenerating(true);
    try {
      const params = getAiParams();
      const result = freeGeminiKey.trim()
        ? await generateNhsoDraftWithFreeGemini(params, freeGeminiKey.trim())
        : generateSmartNhsoProjectDraft(params);

      setCategoryNumber(result.recommendedCategoryNumber);
      setActivityGroups(result.activityGroups);
      const totalGen = result.activityGroups.reduce((s, g) => s + (g.subtotal || 0), 0);
      setAiStatusBanner(
        `✨ AI วิเคราะห์ชื่อโครงการ "${projectName.trim()}" และกลุ่มเป้าหมาย ${params.participantsCount} คน สำเร็จ! • ออกแบบ ${result.activityGroups.length} กิจกรรม พร้อมวัตถุประสงค์ 2-3 ข้อ และตัวชี้วัด (KPI) ที่สอดคล้องกัน • งบประมาณรวม ${totalGen.toLocaleString()} บาท`
      );
      if (goToStep2) {
        setActiveStep(2);
      }
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Individual Field / Full Card AI Generator inside an Activity Card (Context-Aware for Activity 1, 2, 3+)
  const handleAiSuggestSingleField = (
    groupId: string,
    field:
      | 'all_in_group'
      | 'activities'
      | 'objectives'
      | 'targetGroup'
      | 'kpi'
      | 'location_duration'
      | 'budgetLines'
  ) => {
    const errMsg = validateRequiredProjectInputs();
    if (errMsg) {
      setAiValidationError(errMsg);
      alert(errMsg);
      return;
    }
    setAiValidationError(null);

    const params = getAiParams();
    let updatedActTitle = '';

    setActivityGroups((prev) =>
      prev.map((g, idx) => {
        if (g.id !== groupId) return g;
        const smartGroup = generateSmartContextActivityGroup(params, idx, g.activityName);
        updatedActTitle = smartGroup.activityName;

        if (field === 'all_in_group') {
          return {
            ...g,
            activityName: smartGroup.activityName,
            activities: smartGroup.activities,
            objectives: smartGroup.objectives,
            targetGroup: smartGroup.targetGroup,
            targetParticipants: smartGroup.targetParticipants,
            kpi: smartGroup.kpi,
            location: g.location || smartGroup.location,
            duration: g.duration || smartGroup.duration,
            budgetLines: smartGroup.budgetLines,
            subtotal: smartGroup.subtotal,
          };
        }
        if (field === 'activities') {
          return {
            ...g,
            activityName: g.activityName || smartGroup.activityName,
            activities: smartGroup.activities,
          };
        }
        if (field === 'objectives') {
          return { ...g, objectives: smartGroup.objectives };
        }
        if (field === 'targetGroup') {
          return {
            ...g,
            targetGroup: smartGroup.targetGroup,
            targetParticipants: smartGroup.targetParticipants,
          };
        }
        if (field === 'kpi') {
          return { ...g, kpi: smartGroup.kpi };
        }
        if (field === 'location_duration') {
          return {
            ...g,
            location: g.location || smartGroup.location,
            duration: g.duration || smartGroup.duration,
          };
        }
        if (field === 'budgetLines') {
          return {
            ...g,
            budgetLines: smartGroup.budgetLines,
            subtotal: smartGroup.subtotal,
          };
        }
        return g;
      })
    );
    setAiStatusBanner(
      `✨ AI วิเคราะห์และเติมข้อมูลให้สอดคล้องกับ "${updatedActTitle || 'กิจกรรมที่เลือก'}" และโครงการ "${projectName.trim()}" เรียบร้อยแล้ว`
    );
  };

  // Smart Auto-Fill ONLY missing/incomplete fields while preserving existing user text and budget lines!
  const handleAiFillMissingFieldsOnly = () => {
    const errMsg = validateRequiredProjectInputs();
    if (errMsg) {
      setAiValidationError(errMsg);
      return;
    }
    setAiValidationError(null);
    const params = getAiParams();
    let filledCount = 0;

    setActivityGroups((prev) =>
      prev.map((g, idx) => {
        const smartGroup = generateSmartContextActivityGroup(params, idx, g.activityName);
        const validExistingLines = (g.budgetLines || []).filter(
          (l) => Boolean(l.name?.trim()) || (l.total || 0) > 0
        );
        const existingLineCat =
          validExistingLines.map((l) => (l.activityCategory || '').trim()).find(Boolean) || '';
        const nextActName = g.activityName?.trim()
          ? g.activityName
          : existingLineCat || smartGroup.activityName;
        const nextActivities = g.activities?.trim() ? g.activities : smartGroup.activities;
        const nextObjectives = g.objectives?.trim() ? g.objectives : smartGroup.objectives;
        // Also upgrade targetGroup if it is blank OR if it has no numbers (e.g. just "ประชาชนในพื้นที่ตำบลบางเป้า")
        const nextTargetGroup =
          g.targetGroup?.trim() && /\d+/.test(g.targetGroup)
            ? g.targetGroup
            : smartGroup.targetGroup;
        const nextKpi = g.kpi?.trim() ? g.kpi : smartGroup.kpi;
        const nextLocation = g.location?.trim() ? g.location : smartGroup.location;
        const nextDuration = g.duration?.trim() ? g.duration : smartGroup.duration;
        const rawNextLines =
          validExistingLines.length > 0 ? g.budgetLines : smartGroup.budgetLines;
        const distinctLineCats = new Set(
          (rawNextLines || []).map((l) => (l.activityCategory || '').trim()).filter(Boolean)
        );
        const nextLines =
          nextActName && distinctLineCats.size <= 1
            ? (rawNextLines || []).map((l) => ({ ...l, activityCategory: nextActName }))
            : rawNextLines;

        if (!g.activityName?.trim()) filledCount++;
        if (!g.activities?.trim()) filledCount++;
        if (!g.objectives?.trim()) filledCount++;
        if (!g.targetGroup?.trim() || !/\d+/.test(g.targetGroup)) filledCount++;
        if (!g.kpi?.trim()) filledCount++;
        if (!g.location?.trim() || !g.duration?.trim()) filledCount++;
        if (validExistingLines.length === 0) filledCount++;

        return {
          ...g,
          activityName: nextActName,
          activities: nextActivities,
          objectives: nextObjectives,
          targetGroup: nextTargetGroup,
          targetParticipants: g.targetParticipants || smartGroup.targetParticipants,
          kpi: nextKpi,
          location: nextLocation,
          duration: nextDuration,
          budgetLines: nextLines,
          subtotal: nextLines.reduce((s, l) => s + (l.total || 0), 0),
        };
      })
    );

    setAiStatusBanner(
      filledCount > 0
        ? `✨ AI ตรวจสอบและเติมข้อมูลช่องที่ยังว่าง/ไม่สมบูรณ์ จำนวน ${filledCount} จุด ให้ครบถ้วนโดยคงข้อมูลและงบประมาณเดิมของคุณไว้ 100%!`
        : `✅ ตรวจสอบแล้ว: ข้อมูลทุกช่องในตาราง 13 คอลัมน์มีความครบถ้วนสมบูรณ์แล้ว!`
    );
  };

  // Live AI Quality & Compliance Audit Report
  const aiAuditReport = auditNhsoProjectQuality({
    projectName,
    categoryNumber,
    proposingOrg: effectiveOrg,
    responsiblePerson: responsiblePerson || proposerName,
    activityGroups,
    settings,
  });

  // Upload external project file -> AI parses & distills into form -> Immediately discards file to save space
  const handleUploadExternalProjectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzingFile(true);
    setAiValidationError(null);
    try {
      const result = await analyzeUploadedProjectFileWithAi(
        file,
        fiscalYear,
        settings,
        freeGeminiKey.trim()
      );

      setProjectName(result.projectName);
      setCategoryNumber(result.categoryNumber);

      if (result.proposingOrg) {
        if (PRESET_ORGS.includes(result.proposingOrg)) {
          setSelectedOrgPreset(result.proposingOrg);
          setCustomOrgText('');
        } else {
          setSelectedOrgPreset('custom');
          setCustomOrgText(result.proposingOrg);
        }
        const matchedProposer =
          settings.orgProposerDefaults?.[result.proposingOrg] ||
          KNOWN_PROPOSERS.find((kp) => kp.org === result.proposingOrg);
        if (matchedProposer) {
          setResponsiblePerson(matchedProposer.name);
          setProposerName(matchedProposer.name);
          setProposerTitle(matchedProposer.title);
        } else {
          setResponsiblePerson(result.responsiblePerson);
        }
      }

      setAiParticipants(String(result.participantsCount));
      setAiObservers(String(result.observersCount));
      setAiHours(String(result.hoursCount));
      setAiSnackMeals(String(result.snackMealsCount));
      setActivityGroups(result.activityGroups);
      setFileImportSummary(result.summaryReport);
      setAiStatusBanner(
        `✅ AI กลั่นกรองข้อมูลจากไฟล์ "${file.name}" และสร้างเป็นร่างโครงการใหม่เรียบร้อยแล้ว (ลบไฟล์ต้นฉบับออกทันทีเพื่อประหยัดพื้นที่ 100%)`
      );
    } catch (err) {
      console.error('File analysis error:', err);
      alert('ไม่สามารถอ่านข้อมูลจากไฟล์นี้ได้ กรุณาตรวจสอบว่าเป็นไฟล์ Word (.docx), Excel (.xlsx), CSV หรือข้อความ');
    } finally {
      // Immediately clear file input value so the file reference is garbage collected (0 bytes stored)
      if (fileUploadInputRef.current) {
        fileUploadInputRef.current.value = '';
      }
      setIsAnalyzingFile(false);
    }
  };

  const handleRemoveActivityGroup = (groupId: string) => {
    if (activityGroups.length <= 1) {
      alert('โครงการต้องมีอย่างน้อย 1 กิจกรรม');
      return;
    }
    if (!window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบกิจกรรมนี้?')) return;
    setActivityGroups(activityGroups.filter((g) => g.id !== groupId));
  };

  const handleUpdateActivityGroup = (
    groupId: string,
    field: keyof NhsoActivityGroup,
    value: any
  ) => {
    setActivityGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        if (field === 'activityName') {
          const oldName = (g.activityName || '').trim();
          const newName = String(value || '');
          const distinctCats = new Set(
            (g.budgetLines || []).map((l) => (l.activityCategory || '').trim()).filter(Boolean)
          );
          const syncedLines = (g.budgetLines || []).map((l) => {
            const lineCat = (l.activityCategory || '').trim();
            if (!lineCat || lineCat === oldName || distinctCats.size <= 1) {
              return { ...l, activityCategory: newName };
            }
            return l;
          });
          return { ...g, activityName: newName, budgetLines: syncedLines };
        }
        return { ...g, [field]: value };
      })
    );
  };

  // Add budget line to a specific activity group
  const handleAddBudgetLineToGroup = (
    groupId: string,
    name = '',
    unit = 'รายการ',
    unitPrice = 0,
    quantity = 1
  ) => {
    setActivityGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const newLine: NhsoFundBudgetLine = {
          id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          activityCategory: g.activityName,
          name,
          quantity,
          unit,
          unitPrice,
          total: quantity * unitPrice,
        };
        const nextLines = [...(g.budgetLines || []), newLine];
        return {
          ...g,
          budgetLines: nextLines,
          subtotal: nextLines.reduce((s, l) => s + (l.total || 0), 0),
        };
      })
    );
  };

  const handleUpdateBudgetLineInGroup = (
    groupId: string,
    lineId: string,
    field: keyof NhsoFundBudgetLine,
    value: string | number
  ) => {
    setActivityGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextLines = (g.budgetLines || []).map((l) => {
          if (l.id !== lineId) return l;
          const updated = { ...l, [field]: value };
          if (field === 'quantity' || field === 'unitPrice') {
            const q = field === 'quantity' ? Number(value) : l.quantity;
            const p = field === 'unitPrice' ? Number(value) : l.unitPrice;
            updated.total = q * p;
          }
          return updated;
        });
        return {
          ...g,
          budgetLines: nextLines,
          subtotal: nextLines.reduce((s, l) => s + (l.total || 0), 0),
        };
      })
    );
  };

  const handleRemoveBudgetLineFromGroup = (groupId: string, lineId: string) => {
    setActivityGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const nextLines = (g.budgetLines || []).filter((l) => l.id !== lineId);
        return {
          ...g,
          budgetLines: nextLines,
          subtotal: nextLines.reduce((s, l) => s + (l.total || 0), 0),
        };
      })
    );
  };

  // Copy from an existing project template
  const handleApplyTemplate = (tmpl: NhsoProject) => {
    setProjectName(tmpl.projectName.replace('2569', fiscalYear));
    setCategoryNumber(tmpl.categoryNumber || 1);
    if (PRESET_ORGS.includes(tmpl.proposingOrg)) {
      setSelectedOrgPreset(tmpl.proposingOrg);
      setCustomOrgText('');
    } else {
      setSelectedOrgPreset('custom');
      setCustomOrgText(tmpl.proposingOrg);
    }
    setResponsiblePerson(tmpl.responsiblePerson || '');

    const firstGroup = tmpl.activityGroups?.[0];
    const lines = firstGroup ? firstGroup.budgetLines || [] : tmpl.budgetLines || [];
    const speakerLine = lines.find((l) => l.name?.includes('วิทยากร'));
    const snackLine = lines.find((l) => l.name?.includes('อาหารว่าง'));
    const lunchLine = lines.find((l) => l.name?.includes('อาหารกลางวัน'));
    const pCount = tmpl.targetParticipants && tmpl.targetParticipants > 0 ? tmpl.targetParticipants : 30;
    const totalMealCount = lunchLine?.quantity || (snackLine ? Math.round(snackLine.quantity / 2) : pCount + 6);
    const inferredObs = totalMealCount >= pCount ? totalMealCount - pCount : 6;
    const inferredHours = speakerLine ? speakerLine.quantity : 5;
    const inferredSnacks =
      snackLine && totalMealCount > 0
        ? Math.max(1, Math.round(snackLine.quantity / totalMealCount))
        : snackLine
        ? 2
        : 0;

    setAiParticipants(String(pCount));
    setAiObservers(String(inferredObs));
    setAiHours(String(inferredHours));
    setAiSnackMeals(String(inferredSnacks));
    setAiValidationError(null);

    // Clone activity groups
    if (tmpl.activityGroups && tmpl.activityGroups.length > 0) {
      setActivityGroups(
        tmpl.activityGroups.map((g, gIdx) => ({
          ...g,
          id: `act_clone_${gIdx}_${Date.now()}`,
          budgetLines: (g.budgetLines || []).map((l, lIdx) => ({
            ...l,
            id: `line_clone_${gIdx}_${lIdx}_${Date.now()}`,
          })),
        }))
      );
    } else {
      // Fallback single group
      setActivityGroups([
        {
          id: `act_clone_${Date.now()}`,
          activityName: '1. กิจกรรมดำเนินงาน',
          activities: tmpl.activities || '',
          objectives: tmpl.objectives || '',
          targetGroup: tmpl.targetGroup || '',
          targetParticipants: tmpl.targetParticipants || 0,
          kpi: tmpl.kpi || '',
          location: tmpl.location || 'พื้นที่ตำบลบางเป้า',
          duration: tmpl.duration || `ต.ค. ${Number(fiscalYear) - 1} - ก.ย. ${fiscalYear}`,
          budgetLines: (tmpl.budgetLines || []).map((l, lIdx) => ({
            ...l,
            id: `line_clone_${lIdx}_${Date.now()}`,
          })),
          subtotal: tmpl.budgetRequested || 0,
        },
      ]);
    }

    if (tmpl.signers?.proposerName) {
      setProposerName(tmpl.signers.proposerName);
      setProposerTitle(tmpl.signers.proposerTitle);
    }

    setShowTemplatePicker(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err1 = validateStep1Inputs();
    if (err1) {
      setAiValidationError(err1);
      setActiveStep(1);
      return;
    }

    const categoryInfo = NHSO_FUND_CATEGORIES.find((c) => c.number === categoryNumber);
    const cleanedGroups = activityGroups.map((g) => {
      const validLines = (g.budgetLines || []).filter(
        (l) => Boolean(l.name?.trim()) || (l.total || 0) > 0
      );
      const actName = (g.activityName || '').trim();
      const distinctCats = new Set(
        validLines.map((l) => (l.activityCategory || '').trim()).filter(Boolean)
      );
      const syncedLines =
        actName && distinctCats.size <= 1
          ? validLines.map((l) => ({ ...l, activityCategory: actName }))
          : validLines;
      const sub = syncedLines.reduce((s, l) => s + (l.total || 0), 0);
      return {
        ...g,
        budgetLines: syncedLines,
        subtotal: sub,
      };
    });

    // Flatten all valid budget lines
    const allLines: NhsoFundBudgetLine[] = [];
    cleanedGroups.forEach((g) => {
      (g.budgetLines || []).forEach((l) => allLines.push(l));
    });

    const isAlreadyApproved =
      initialProject &&
      (initialProject.status === 'approved' ||
        initialProject.status === 'approved_reduced' ||
        initialProject.status === 'completed' ||
        initialProject.committeeDecision === 'approve');

    const nextOrderNum =
      initialProject?.orderNumber ||
      existingProjects
        .filter((p) => p.fiscalYear === fiscalYear)
        .reduce((max, p) => Math.max(max, p.orderNumber || 0), 0) + 1;

    const projectToSave: NhsoProject = {
      ...(initialProject || {}),
      id: initialProject?.id || `NHSO-${fiscalYear.slice(-2)}-${Date.now().toString().slice(-4)}`,
      fiscalYear,
      orderNumber: nextOrderNum,
      projectCode,
      projectName: projectName.trim(),
      categoryNumber,
      categoryName: categoryInfo?.title || `ประเภทที่ ${categoryNumber}`,
      proposingOrg: effectiveOrg.trim() || 'หน่วยงานในตำบลบางเป้า',
      responsiblePerson: responsiblePerson.trim() || proposerName.trim() || effectiveOrg,
      phone: phone.trim(),

      // Activity Groups
      activityGroups: cleanedGroups,

      // Top-level fallbacks
      activities: cleanedGroups.map((g) => g.activities).filter(Boolean).join('\n\n'),
      objectives: cleanedGroups.map((g) => g.objectives).filter(Boolean).join('\n\n'),
      targetGroup: cleanedGroups.map((g) => g.targetGroup).filter(Boolean).join('\n\n'),
      targetParticipants:
        cleanedGroups.reduce((s, g) => s + (g.targetParticipants || 0), 0) ||
        Number(aiParticipants) ||
        0,
      kpi: cleanedGroups.map((g) => g.kpi).filter(Boolean).join('\n\n'),
      location: cleanedGroups.map((g) => g.location).filter(Boolean).join(' / '),
      duration: cleanedGroups.map((g) => g.duration).filter(Boolean).join(' / '),

      budgetLines: allLines,
      budgetRequested: grandTotal,
      budgetApproved: isAlreadyApproved
        ? initialProject?.status === 'approved_reduced' && initialProject.budgetApproved > 0
          ? initialProject.budgetApproved
          : grandTotal
        : 0,
      status: initialProject?.status || 'submitted',
      committeeDecision: initialProject?.committeeDecision || 'pending',
      committeeComment: initialProject?.committeeComment || '',

      signers: {
        proposerName: proposerName.trim() || responsiblePerson.trim(),
        proposerTitle: proposerTitle.trim() || 'ผู้เสนอโครงการ',
        endorserName: endorserName.trim() || settings.defaultEndorserName,
        endorserTitle: endorserTitle.trim() || settings.defaultEndorserTitle,
        approverName: approverName.trim() || settings.defaultApproverName,
        approverTitle: approverTitle.trim() || settings.defaultApproverTitle,
      },
      createdAt: initialProject?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(projectToSave);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl max-h-[95vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-xl backdrop-blur-md">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                {initialProject ? 'แก้ไขแบบเสนอโครงการ' : 'เขียนแบบเสนอโครงการขอรับงบ สปสช.'}
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/20 font-semibold">
                  ปีงบ {fiscalYear}
                </span>
              </h2>
              <p className="text-xs text-white/80 mt-0.5">
                รองรับหลายกิจกรรม (เช่น อบรม + ฝึกปฏิบัติว่ายน้ำ) และคิดคำนวณงบประมาณอัตโนมัติ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Hidden file input for zero-storage AI Project File Analyzer */}
            <input
              ref={fileUploadInputRef}
              type="file"
              accept=".docx,.xlsx,.csv,.txt,.json,.pdf"
              onChange={handleUploadExternalProjectFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={isAnalyzingFile}
              onClick={() => fileUploadInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all hover:scale-[1.02] disabled:opacity-60"
              title="อัปโหลดไฟล์โครงการที่ส่งมาจากหน่วยงานอื่น ให้ AI สกัดข้อมูลลงฟอร์มทันทีโดยไม่เก็บไฟล์ไว้ในระบบ"
            >
              <Upload className="w-3.5 h-3.5" />
              {isAnalyzingFile
                ? 'AI กำลังอ่านไฟล์...'
                : '📂 อัปโหลดไฟล์โครงการให้ AI กลั่นกรอง (ไม่เก็บไฟล์)'}
            </button>
            {existingProjects.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTemplatePicker(true)}
                className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                title="คัดลอกจากโครงการปี 69 มาเป็นแม่แบบ"
              >
                <Copy className="w-3.5 h-3.5" />
                คัดลอกจากโครงการเดิม
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Step Wizard Navigation */}
        <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs">
          <button
            type="button"
            onClick={() => setActiveStep(1)}
            className={`py-3 px-4 font-semibold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeStep === 1
                ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                activeStep === 1
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}
            >
              1
            </span>
            <span>ข้อมูลทั่วไป & หน่วยงาน</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const errMsg = validateStep1Inputs();
              if (errMsg) {
                setAiValidationError(errMsg);
                return;
              }
              setAiValidationError(null);
              setActiveStep(2);
            }}
            className={`py-3 px-4 font-semibold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeStep === 2
                ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                activeStep === 2
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}
            >
              2
            </span>
            <span>
              กิจกรรม & งบประมาณ ({activityGroups.length} กิจกรรม • {grandTotal.toLocaleString()} บ.)
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const err1 = validateStep1Inputs();
              if (err1) {
                setAiValidationError(err1);
                setActiveStep(1);
                return;
              }
              const err2 = validateStep2Inputs();
              if (err2) {
                setAiValidationError(err2);
                setActiveStep(2);
                return;
              }
              setAiValidationError(null);
              setActiveStep(3);
            }}
            className={`py-3 px-4 font-semibold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeStep === 3
                ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                activeStep === 3
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}
            >
              3
            </span>
            <span>ตรวจสอบสรุป & ผู้ลงนาม</span>
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* STEP 1: GENERAL INFO (SIMPLIFIED & CLEAN) */}
          {activeStep === 1 && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              {fileImportSummary && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-900 dark:text-emerald-200 whitespace-pre-line flex items-start justify-between gap-2 shadow-sm">
                  <div>
                    <div className="font-bold mb-1">✅ AI สกัดข้อมูลจากไฟล์โครงการเรียบร้อยแล้ว:</div>
                    <span>{fileImportSummary.join('\n')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFileImportSummary(null)}
                    className="text-slate-400 hover:text-slate-600 font-bold px-1"
                  >
                    ✕
                  </button>
                </div>
              )}

              {aiValidationError && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 whitespace-pre-line flex items-start justify-between gap-2">
                  <span>⚠️ {aiValidationError}</span>
                  <button
                    type="button"
                    onClick={() => setAiValidationError(null)}
                    className="text-red-500 hover:text-red-700 font-bold"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 1. Category Dropdown (All 8 categories) */}
              <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 rounded-xl p-4 shadow-2xs">
                <label className="block text-xs font-bold text-emerald-900 dark:text-emerald-300 mb-1.5 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  1. ประเภทโครงการ สปสช. (ตามประกาศข้อ 10 ทั้ง 8 ประเภท) <span className="text-red-500">*</span>
                </label>
                <select
                  value={categoryNumber}
                  onChange={(e) => setCategoryNumber(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-sm font-semibold focus:ring-2 focus:ring-emerald-500"
                >
                  {NHSO_FUND_CATEGORIES.map((cat) => (
                    <option key={cat.number} value={cat.number}>
                      {cat.title}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    📌 {NHSO_FUND_CATEGORIES.find((c) => c.number === categoryNumber)?.description}
                  </p>
                  {(projectName.trim().length > 4 || effectiveOrg.trim().length > 0) &&
                    (() => {
                      const rec = recommendNhsoCategory(projectName, effectiveOrg);
                      if (rec.categoryNumber !== categoryNumber) {
                        return (
                          <button
                            type="button"
                            onClick={() => setCategoryNumber(rec.categoryNumber)}
                            className="px-2.5 py-1 rounded-lg bg-violet-100 hover:bg-violet-200 dark:bg-violet-950/80 text-violet-800 dark:text-violet-200 border border-violet-300 dark:border-violet-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Sparkles className="w-3 h-3 text-violet-600" />
                            <span>
                              AI แนะนำประเภทที่ {rec.categoryNumber} ({rec.reason.split(' ')[0]}...) — คลิกเพื่อเปลี่ยน
                            </span>
                          </button>
                        );
                      }
                      return (
                        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          ✓ ตรงตามเกณฑ์ที่ AI วิเคราะห์ ({rec.reason})
                        </span>
                      );
                    })()}
                </div>
              </div>

              {/* 2. Project Name + Fiscal Year / Code / Target Count */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4 shadow-2xs">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    2. ชื่อโครงการ (แผนงาน/โครงการ) <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={projectName}
                    onChange={(e) => {
                      setProjectName(e.target.value);
                      if (aiValidationError) setAiValidationError(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    placeholder="ตัวอย่าง: โครงการบางเป้าเฝ้าระวัง ป้องกันเด็กจมน้ำ ประจำปี 2570 หรือ โครงการใส่ใจดูแลกลุ่มเสี่ยงเบาหวาน-ความดันโลหิตสูง"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      ปีงบประมาณ <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={fiscalYear}
                      onChange={(e) => setFiscalYear(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold"
                      placeholder="2570"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      รหัสโครงการ / ลำดับ
                    </label>
                    <input
                      type="text"
                      value={projectCode}
                      onChange={(e) => setProjectCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      placeholder="เช่น กองทุน-70-001"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      กลุ่มเป้าหมายโดยประมาณ (คน)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={aiParticipants}
                      onChange={(e) => setAiParticipants(e.target.value)}
                      placeholder="เช่น 30 หรือ 50 คน (ไม่บังคับ)"
                      className="w-full px-3 py-2 rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50/40 dark:bg-slate-900 text-sm font-bold text-blue-700 dark:text-blue-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      เบอร์โทรศัพท์ติดต่อ
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      placeholder="เช่น 075-207038"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Unified Proposing Organization & Responsible Person Card */}
              <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    3. หน่วยงานผู้ขอรับงบประมาณ & ผู้รับผิดชอบโครงการ <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    ✨ เลือกหน่วยงานแล้วระบบจะเติมชื่อผู้รับผิดชอบและผู้ลงนามให้อัตโนมัติ
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      เลือกหน่วยงาน / ชมรมในตำบลบางเป้า:
                    </span>
                    <select
                      value={selectedOrgPreset}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedOrgPreset(val);
                        if (aiValidationError) setAiValidationError(null);
                        if (!val) {
                          setCustomOrgText('');
                          setResponsiblePerson('');
                          setProposerName('');
                          setProposerTitle('');
                          return;
                        }
                        if (val !== 'custom') {
                          setCustomOrgText('');
                          const orgDefault =
                            settings.orgProposerDefaults?.[val] ||
                            KNOWN_PROPOSERS.find((kp) => kp.org === val);
                          if (orgDefault) {
                            setProposerName(orgDefault.name);
                            setProposerTitle(orgDefault.title);
                            setResponsiblePerson(orgDefault.name);
                          }
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 shadow-2xs focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">-- คลิกเพื่อเลือกหน่วยงานผู้ขอรับงบประมาณ --</option>
                      {PRESET_ORGS.map((org) => {
                        const kp =
                          settings.orgProposerDefaults?.[org] ||
                          KNOWN_PROPOSERS.find((item) => item.org === org);
                        return (
                          <option key={org} value={org}>
                            {org} {kp ? `(${kp.name})` : ''}
                          </option>
                        );
                      })}
                      <option value="custom">✏️ พิมพ์ระบุหน่วยงาน/กลุ่มประชาชนใหม่เอง</option>
                    </select>
                  </div>

                  {selectedOrgPreset === 'custom' ? (
                    <div>
                      <span className="block text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                        ระบุชื่อหน่วยงาน / กลุ่มประชาชน: <span className="text-red-500">*</span>
                      </span>
                      <input
                        type="text"
                        value={customOrgText}
                        onChange={(e) => {
                          setCustomOrgText(e.target.value);
                          if (aiValidationError) setAiValidationError(null);
                        }}
                        placeholder="พิมพ์ชื่อหน่วยงาน/กลุ่มประชาชน..."
                        className="w-full px-3 py-2.5 rounded-lg border-2 border-emerald-500 bg-white dark:bg-slate-900 text-sm font-semibold"
                      />
                    </div>
                  ) : (
                    <div>
                      <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        ผู้รับผิดชอบโครงการ / ผู้เสนอ (แก้ไขได้):
                      </span>
                      <input
                        type="text"
                        value={responsiblePerson}
                        onChange={(e) => {
                          setResponsiblePerson(e.target.value);
                          if (!proposerName) setProposerName(e.target.value);
                        }}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
                        placeholder="เช่น นางสาวปฐมาภรณ์  จันทร์แจ่ม"
                      />
                    </div>
                  )}
                </div>

                {selectedOrgPreset === 'custom' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        ชื่อ-สกุล ผู้รับผิดชอบ / ผู้เสนอโครงการ
                      </label>
                      <input
                        type="text"
                        value={responsiblePerson}
                        onChange={(e) => {
                          setResponsiblePerson(e.target.value);
                          setProposerName(e.target.value);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        placeholder="ระบุชื่อ-นามสกุลผู้รับผิดชอบ"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        ตำแหน่งผู้เสนอโครงการ
                      </label>
                      <input
                        type="text"
                        value={proposerTitle}
                        onChange={(e) => setProposerTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        placeholder="เช่น ประธานกลุ่ม / หัวหน้าหน่วยงาน"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Quick AI Draft Shortcut Banner at bottom of Step 1 */}
              <div className="bg-gradient-to-r from-violet-50 via-fuchsia-50 to-indigo-50 dark:from-violet-950/30 dark:via-fuchsia-950/20 dark:to-indigo-950/30 border border-violet-200 dark:border-violet-800/70 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-violet-950 dark:text-violet-200 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-violet-600" />
                    <span>ทางลัดอัจฉริยะ: ให้ AI ช่วยร่างกิจกรรม วัตถุประสงค์ KPI และคำนวณงบประมาณให้ทันที</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    เพียงกรอกชื่อโครงการและเลือกหน่วยงานด้านบน แล้วกดปุ่มขวาเพื่อสร้างร่างตาราง 13 ช่องในขั้นตอนที่ 2 อัตโนมัติ (แก้ไขปรับลดได้ทุกช่อง)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isAiGenerating}
                  onClick={() => {
                    const err1 = validateStep1Inputs();
                    if (err1) {
                      setAiValidationError(err1);
                      return;
                    }
                    handleRunFullAiDraft(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md transition-all hover:scale-[1.01] whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>✨ ให้ AI ร่างกิจกรรม & ไปขั้นตอนที่ 2 ➔</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ACTIVITIES & BUDGET (13 COLUMNS WITH MULTIPLE ACTIVITIES) */}
          {activeStep === 2 && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Comprehensive Smart AI Assistant Panel in Step 2 */}
              <div className="bg-gradient-to-br from-violet-50 via-fuchsia-50 to-indigo-50 dark:from-violet-950/40 dark:via-fuchsia-950/30 dark:to-indigo-950/40 border-2 border-violet-200 dark:border-violet-800/70 rounded-2xl p-4 space-y-3.5 text-xs text-slate-800 dark:text-slate-200 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="p-2 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-sm mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-violet-950 dark:text-violet-200">
                          ผู้ช่วย AI อัจฉริยะ (ฟรี 100%): ช่วยคิดรายช่อง หรือร่างครบทั้งโครงการ
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                          สอดคล้องกันทั้งโครงการ
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        วิเคราะห์จากชื่อโครงการ{' '}
                        <strong className="text-violet-800 dark:text-violet-300">
                          "{projectName.trim() || 'ยังไม่ได้ระบุชื่อโครงการ'}"
                        </strong>{' '}
                        และกลุ่มเป้าหมาย{' '}
                        <strong className="text-violet-800 dark:text-violet-300">
                          {aiParticipants || '0'} คน
                        </strong>{' '}
                        • ช่วยออกแบบว่าควรมีกี่กิจกรรม พร้อมคิดวัตถุประสงค์ (2-3 ข้อ) กลุ่มเป้าหมาย ตัวชี้วัด (KPI) และตารางงบประมาณให้สอดคล้องกันทั้งหมด
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGeminiKeyBox((v) => !v)}
                      className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:underline"
                    >
                      {showGeminiKeyBox ? 'ซ่อนตั้งค่า Gemini API' : '⚙️ เชื่อมต่อ Gemini API (ทางเลือกเสริม)'}
                    </button>
                  </div>
                </div>

                {showGeminiKeyBox && (
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-violet-200 dark:border-violet-800 text-xs space-y-2">
                    <div className="font-semibold text-slate-700 dark:text-slate-200">
                      🤖 โหมด AI อัจฉริยะ 2 ระบบ (ฟรี 100% ทั้งคู่):
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      • <strong>ระบบที่ 1 (ทำงานทันทีโดยไม่ต้องใส่คีย์):</strong> NHSO Expert AI ในตัวเครื่อง วิเคราะห์จากคลังความรู้ระเบียบ สปสช. และฐานข้อมูลโครงการจริงของ ทต.บางเป้า ฟรีถาวร 100%<br />
                      • <strong>ระบบที่ 2 (ทางเลือกเสริม ฟรี):</strong> หากต้องการใช้ Google Gemini 2.5 Flash ช่วยแต่งประโยคเพิ่มเติม สามารถนำ Free API Key จาก aistudio.google.com มาวางด้านล่าง
                    </p>
                    <input
                      type="password"
                      value={freeGeminiKey}
                      onChange={(e) => {
                        setFreeGeminiKey(e.target.value);
                        saveStoredFreeGeminiKey(e.target.value);
                      }}
                      placeholder="วาง Gemini API Key ฟรี (AIza...) หรือเว้นว่างเพื่อใช้ AI ในตัวเครื่องฟรีทันที"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                  </div>
                )}

                {/* Live synced parameters + activity count selector (Smart defaults, non-blocking) */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                  <div className="bg-white/90 dark:bg-slate-900/80 p-2 rounded-xl border border-violet-200 dark:border-slate-700">
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                      กลุ่มเป้าหมาย (คน)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={aiParticipants}
                      onChange={(e) => {
                        setAiParticipants(e.target.value);
                        if (aiValidationError) setAiValidationError(null);
                      }}
                      placeholder="เช่น 30 (ค่าเริ่มต้น 30)"
                      className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-violet-700 dark:text-violet-300 text-xs"
                    />
                  </div>
                  <div className="bg-white/90 dark:bg-slate-900/80 p-2 rounded-xl border border-violet-200 dark:border-slate-700">
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                      ผู้สังเกตการณ์/จนท. (คน)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={aiObservers}
                      onChange={(e) => {
                        setAiObservers(e.target.value);
                        if (aiValidationError) setAiValidationError(null);
                      }}
                      placeholder="เช่น 6 (หรือใส่ 0)"
                      className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-violet-700 dark:text-violet-300 text-xs"
                    />
                  </div>
                  <div className="bg-white/90 dark:bg-slate-900/80 p-2 rounded-xl border border-violet-200 dark:border-slate-700">
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                      ชั่วโมงวิทยากร (ชม.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={aiHours}
                      onChange={(e) => {
                        setAiHours(e.target.value);
                        if (aiValidationError) setAiValidationError(null);
                      }}
                      placeholder="เช่น 5 (หรือใส่ 0)"
                      className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-violet-700 dark:text-violet-300 text-xs"
                    />
                  </div>
                  <div className="bg-white/90 dark:bg-slate-900/80 p-2 rounded-xl border border-violet-200 dark:border-slate-700">
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                      อาหารว่าง (มื้อ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={4}
                      value={aiSnackMeals}
                      onChange={(e) => {
                        setAiSnackMeals(e.target.value);
                        if (aiValidationError) setAiValidationError(null);
                      }}
                      placeholder="เช่น 2 (หรือใส่ 0)"
                      className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-violet-700 dark:text-violet-300 text-xs"
                    />
                  </div>
                  <div className="bg-white/90 dark:bg-slate-900/80 p-2 rounded-xl border border-violet-200 dark:border-slate-700 col-span-2 sm:col-span-1">
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                      จำนวนกิจกรรมที่ให้ AI ออกแบบ
                    </label>
                    <select
                      value={aiActivityCountMode}
                      onChange={(e) => setAiActivityCountMode(e.target.value as any)}
                      className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-xs bg-white dark:bg-slate-800 text-violet-800 dark:text-violet-200"
                    >
                      <option value="auto">✨ AI วิเคราะห์อัตโนมัติ</option>
                      <option value="single">1 กิจกรรมหลัก</option>
                      <option value="two">2 กิจกรรม (อบรม + ติดตามผล)</option>
                      <option value="three">3 กิจกรรม (อบรม + ติดตาม + สรุปผล)</option>
                    </select>
                  </div>
                </div>

                {/* Checkboxes & Main AI Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiIncludeLunch}
                        onChange={(e) => setAiIncludeLunch(e.target.checked)}
                        className="rounded text-violet-600"
                      />
                      <span>มีอาหารกลางวัน (75 บ.)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiIncludeVinyl}
                        onChange={(e) => setAiIncludeVinyl(e.target.checked)}
                        className="rounded text-violet-600"
                      />
                      <span>มีป้ายไวนิล (450 บ.)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiIncludeMaterials}
                        onChange={(e) => setAiIncludeMaterials(e.target.checked)}
                        className="rounded text-violet-600"
                      />
                      <span>มีค่าเอกสาร/วัสดุอบรม (50 บ./ชุด)</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAiFillMissingFieldsOnly}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold flex items-center gap-1.5 shadow-sm transition-all hover:scale-[1.01] whitespace-nowrap cursor-pointer"
                      title="ให้ AI ตรวจสอบและเติมเฉพาะช่องที่ยังว่างหรือยังไม่สมบูรณ์ (เช่น กิจกรรม, วัตถุประสงค์, กลุ่มเป้าหมาย) โดยไม่ลบข้อมูลและตารางงบเดิมของคุณ"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>✨ เติมเฉพาะช่องที่ยังว่าง (คงงบเดิมไว้)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRunFullAiDraft(false)}
                      disabled={isAiGenerating}
                      className="px-4 py-2 bg-gradient-to-r from-violet-600 via-fuchsia-600 to-indigo-600 hover:from-violet-700 hover:via-fuchsia-700 hover:to-indigo-700 disabled:opacity-60 text-white rounded-xl font-extrabold flex items-center gap-1.5 shadow-md transition-all hover:scale-[1.01] whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      {isAiGenerating
                        ? 'กำลังวิเคราะห์และร่างโครงการ...'
                        : '✨ ร่างใหม่ครบทั้งโครงการ + คำนวณงบ'}
                    </button>
                    <button
                      type="button"
                      onClick={handleAddActivityGroup}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center gap-1 shadow-sm transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> เพิ่มกิจกรรมที่ {activityGroups.length + 1}
                    </button>
                  </div>
                </div>

                {/* Live AI Quality & Completeness Checker Bar inside Step 2 */}
                {aiAuditReport.warnings.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50/95 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="text-amber-900 dark:text-amber-200">
                      <span className="font-extrabold">
                        🔍 AI ตรวจพบช่องที่ยังว่างหรือควรปรับปรุง ({aiAuditReport.warnings.length} จุด):
                      </span>{' '}
                      <span>{aiAuditReport.warnings.slice(0, 2).join(' • ')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAiFillMissingFieldsOnly}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] shadow-2xs cursor-pointer whitespace-nowrap"
                    >
                      ✨ ให้ AI เติมช่องที่ขาดให้ครบทันที
                    </button>
                  </div>
                )}

                {aiValidationError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300 whitespace-pre-line">
                    ⚠️ {aiValidationError}
                  </div>
                )}
              </div>

              {aiStatusBanner && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
                  <span>{aiStatusBanner}</span>
                  <button
                    type="button"
                    onClick={() => setAiStatusBanner(null)}
                    className="text-emerald-600 hover:text-emerald-800 font-bold"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Render each activity group card */}
              {activityGroups.map((group, gIdx) => {
                const groupSubtotal = (group.budgetLines || []).reduce(
                  (s, l) => s + (l.total || 0),
                  0
                );

                return (
                  <div
                    key={group.id || gIdx}
                    className="border-2 border-slate-200 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/60 dark:bg-slate-800/30 space-y-4 shadow-sm relative"
                  >
                    {/* Activity Header Bar */}
                    <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                          <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                            {gIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={group.activityName}
                            onChange={(e) =>
                              handleUpdateActivityGroup(group.id, 'activityName', e.target.value)
                            }
                            placeholder={
                              gIdx === 0
                                ? `ตัวอย่าง: 1. กิจกรรมอบรมให้ความรู้และปรับเปลี่ยนพฤติกรรม`
                                : `ตัวอย่าง: ${gIdx + 1}. กิจกรรมการติดตามผล หรือ กิจกรรมฝึกปฏิบัติฐานการเรียนรู้`
                            }
                            className="font-bold text-sm px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 flex-1"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'all_in_group')}
                            className="px-3 py-1 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all"
                            title="ให้ AI วิเคราะห์จากชื่อกิจกรรมของใบนี้และชื่อโครงการ เพื่อเติมครบทั้ง กิจกรรม + วัตถุประสงค์ + กลุ่มเป้าหมาย + KPI + รายการค่าใช้จ่าย"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            ✨ AI เติมข้อมูลกิจกรรมที่ {gIdx + 1} ให้สอดคล้องกับชื่อกิจกรรม
                          </button>

                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-3 py-1 rounded-lg">
                            งบกิจกรรมนี้: {groupSubtotal.toLocaleString()} บาท
                          </span>
                          {activityGroups.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveActivityGroup(group.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-white dark:hover:bg-slate-700 transition-colors"
                              title="ลบกิจกรรมนี้"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quick Activity Name Suggestions for Activity 2+ */}
                      {gIdx >= 1 && (
                        <div className="flex flex-wrap items-center gap-1.5 pl-8 text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400 font-semibold">
                            💡 เลือกชื่อกิจกรรมที่ {gIdx + 1} ยอดนิยม (คลิกเพื่อตั้งชื่อและให้ AI เติมข้อมูลให้ตรงกัน):
                          </span>
                          {[
                            `${gIdx + 1}. กิจกรรมการติดตามผล`,
                            `${gIdx + 1}. กิจกรรมฝึกปฏิบัติและฐานการเรียนรู้`,
                            `${gIdx + 1}. กิจกรรมรณรงค์และตรวจคัดกรองเชิงรุกในชุมชน`,
                            `${gIdx + 1}. กิจกรรมการทำหัตถการ`,
                          ].map((presetActName) => (
                            <button
                              key={presetActName}
                              type="button"
                              onClick={() => {
                                handleUpdateActivityGroup(group.id, 'activityName', presetActName);
                              }}
                              className={`px-2 py-0.5 rounded-full border font-semibold transition-colors ${
                                group.activityName === presetActName
                                  ? 'bg-violet-600 text-white border-violet-600'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-violet-400'
                              }`}
                            >
                              {presetActName}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Columns 2 to 7 Form */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            กิจกรรม (คอลัมน์ที่ 2) <span className="text-red-500">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'activities')}
                            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:text-violet-800 flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 transition-colors"
                          >
                            <Sparkles className="w-3 h-3" /> ✨ AI ช่วยคิดกิจกรรม
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={group.activities}
                          onChange={(e) =>
                            handleUpdateActivityGroup(group.id, 'activities', e.target.value)
                          }
                          placeholder="ตัวอย่าง: - อบรมให้ความรู้เรื่องการช่วยเหลือผู้จมน้ำและการปฐมพยาบาลเบื้องต้น จำนวน 1 วัน"
                          className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            วัตถุประสงค์ (คอลัมน์ที่ 3) <span className="text-red-500">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'objectives')}
                            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:text-violet-800 flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 transition-colors"
                          >
                            <Sparkles className="w-3 h-3" /> ✨ AI ช่วยคิดวัตถุประสงค์
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={group.objectives}
                          onChange={(e) =>
                            handleUpdateActivityGroup(group.id, 'objectives', e.target.value)
                          }
                          placeholder="ตัวอย่าง: 1. เพื่อให้กลุ่มเป้าหมายมีความรู้ความเข้าใจในการดูแลสุขภาพและการป้องกันโรคเพิ่มขึ้น"
                          className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            กลุ่มเป้าหมาย (คอลัมน์ที่ 4)
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'targetGroup')}
                            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:text-violet-800 flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 transition-colors"
                          >
                            <Sparkles className="w-3 h-3" /> ✨ AI ช่วยคิดกลุ่มเป้าหมาย
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={group.targetGroup}
                          onChange={(e) =>
                            handleUpdateActivityGroup(group.id, 'targetGroup', e.target.value)
                          }
                          placeholder="ตัวอย่าง: 1. เด็กและเยาวชน อายุ 6-15 ปี จำนวน 30 คน / 2. วิทยากรและเจ้าหน้าที่ 7 คน (รวม 37 คน)"
                          className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            ตัวชี้วัด (KPI) (คอลัมน์ที่ 5)
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'kpi')}
                            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:text-violet-800 flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 transition-colors"
                          >
                            <Sparkles className="w-3 h-3" /> ✨ AI ช่วยคิดตัวชี้วัด (KPI)
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={group.kpi}
                          onChange={(e) =>
                            handleUpdateActivityGroup(group.id, 'kpi', e.target.value)
                          }
                          placeholder="ตัวอย่าง: 1. ร้อยละ 80 ของผู้เข้ารับการอบรมมีความรู้และทักษะการดูแลสุขภาพเพิ่มขึ้น"
                          className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 dark:text-slate-300">
                            พื้นที่ดำเนินการ (คอลัมน์ที่ 6)
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'location_duration')}
                            className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:text-violet-800 flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-800 transition-colors"
                          >
                            <Sparkles className="w-3 h-3" /> ✨ AI แนะนำพื้นที่ & ระยะเวลา
                          </button>
                        </div>
                        <input
                          type="text"
                          value={group.location}
                          onChange={(e) =>
                            handleUpdateActivityGroup(group.id, 'location', e.target.value)
                          }
                          placeholder="ตัวอย่าง: ห้องประชุมศาลหลักเมืองท่า หรือ พื้นที่ตำบลบางเป้า"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      <div>
                        <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                          ระยะเวลาดำเนินการ (คอลัมน์ที่ 7)
                        </label>
                        <input
                          type="text"
                          value={group.duration}
                          onChange={(e) =>
                            handleUpdateActivityGroup(group.id, 'duration', e.target.value)
                          }
                          placeholder={`ตัวอย่าง: ต.ค. ${Number(fiscalYear) - 1} - ก.ย. ${fiscalYear}`}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    {/* Budget Table for this Activity Group */}
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5 text-emerald-600" />
                          รายการค่าใช้จ่ายในกิจกรรมนี้ ({group.budgetLines?.length || 0} รายการ)
                        </span>

                        {/* Quick Presets + AI Budget Button */}
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleAiSuggestSingleField(group.id, 'budgetLines')}
                            className="px-2.5 py-0.5 rounded bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold hover:from-violet-700 hover:to-fuchsia-700 flex items-center gap-1 shadow-sm"
                          >
                            <Sparkles className="w-3 h-3" /> ✨ AI ช่วยคิดรายการค่าใช้จ่าย
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าตอบแทนวิทยากร`,
                                'ชั่วโมง',
                                settings.standardRates?.speakerHourly || 600,
                                Math.max(1, Number(aiHours) || 5)
                              )
                            }
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-emerald-500"
                          >
                            + วิทยากร (600 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const totalP = (Number(aiParticipants) || 30) + (Number(aiObservers) || 0);
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าอาหารกลางวัน`,
                                'ชุด',
                                settings.standardRates?.lunchPerMeal || 75,
                                totalP
                              );
                            }}
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-emerald-500"
                          >
                            + อาหารกลางวัน (75 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const totalP = (Number(aiParticipants) || 30) + (Number(aiObservers) || 0);
                              const meals = Math.max(1, Number(aiSnackMeals) || 2);
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าอาหารว่างและเครื่องดื่ม`,
                                'ชุด',
                                settings.standardRates?.snackPerMeal || 25,
                                totalP * meals
                              );
                            }}
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-emerald-500"
                          >
                            + อาหารว่าง (25 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าป้ายไวนิลขนาด 1.2*2.5 เมตร`,
                                'ป้าย',
                                settings.standardRates?.vinylPerBanner || 450,
                                1
                              )
                            }
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-emerald-500"
                          >
                            + ไวนิล (450 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าเครื่องวัดความดันโลหิต`,
                                'เครื่อง',
                                3500,
                                1
                              )
                            }
                            className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 hover:border-blue-500"
                          >
                            + เครื่องวัดความดัน (3,500 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าเครื่องชั่งน้ำหนัก`,
                                'เครื่อง',
                                1000,
                                1
                              )
                            }
                            className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 hover:border-blue-500"
                          >
                            + เครื่องชั่งน้ำหนัก (1,000 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าเครื่องเจาะน้ำตาล`,
                                'เครื่อง',
                                1800,
                                3
                              )
                            }
                            className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 hover:border-blue-500"
                          >
                            + เครื่องเจาะน้ำตาล (1,800 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                `${gIdx + 1}.${(group.budgetLines?.length || 0) + 1}) ค่าวัสดุอุปกรณ์ประจำฐานการเรียนรู้`,
                                'ฐาน',
                                1500,
                                3
                              )
                            }
                            className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 hover:border-blue-500"
                          >
                            + วัสดุฐานการเรียนรู้ (1,500 บ.)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddBudgetLineToGroup(
                                group.id,
                                '',
                                '',
                                0,
                                0
                              )
                            }
                            className="px-2.5 py-0.5 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700 flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> เพิ่มแถวว่าง
                          </button>
                        </div>
                      </div>

                      {/* Line Items Table */}
                      <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm bg-white dark:bg-slate-900">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                            <tr>
                              <th className="py-2 px-3">รายการค่าใช้จ่าย</th>
                              <th className="py-2 px-2 w-20 text-center">จำนวน</th>
                              <th className="py-2 px-2 w-20 text-center">หน่วย</th>
                              <th className="py-2 px-2 w-28 text-right">ราคา/หน่วย</th>
                              <th className="py-2 px-3 w-28 text-right">รวมเงิน (บาท)</th>
                              <th className="py-2 px-2 w-10 text-center">ลบ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {(group.budgetLines || []).map((line, lIdx) => (
                              <tr key={line.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="p-1.5">
                                  <input
                                    type="text"
                                    value={line.name}
                                    onChange={(e) =>
                                      handleUpdateBudgetLineInGroup(
                                        group.id,
                                        line.id,
                                        'name',
                                        e.target.value
                                      )
                                    }
                                    placeholder={`ตัวอย่าง: ${gIdx + 1}.${lIdx + 1}) ค่าตอบแทนวิทยากร`}
                                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="number"
                                    value={line.quantity === 0 ? '' : line.quantity}
                                    onChange={(e) =>
                                      handleUpdateBudgetLineInGroup(
                                        group.id,
                                        line.id,
                                        'quantity',
                                        e.target.value === '' ? 0 : e.target.value
                                      )
                                    }
                                    placeholder="เช่น 5"
                                    className="w-full px-1 py-1 text-center rounded border border-slate-200 dark:border-slate-700 text-xs"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="text"
                                    value={line.unit}
                                    onChange={(e) =>
                                      handleUpdateBudgetLineInGroup(
                                        group.id,
                                        line.id,
                                        'unit',
                                        e.target.value
                                      )
                                    }
                                    placeholder="เช่น ชั่วโมง/ชุด"
                                    className="w-full px-1 py-1 text-center rounded border border-slate-200 dark:border-slate-700 text-xs"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    type="number"
                                    step="any"
                                    value={line.unitPrice === 0 ? '' : line.unitPrice}
                                    onChange={(e) =>
                                      handleUpdateBudgetLineInGroup(
                                        group.id,
                                        line.id,
                                        'unitPrice',
                                        e.target.value === '' ? 0 : e.target.value
                                      )
                                    }
                                    placeholder="เช่น 600"
                                    className="w-full px-2 py-1 text-right rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                                  />
                                </td>
                                <td className="p-1.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                  {(line.total || 0).toLocaleString()}
                                </td>
                                <td className="p-1.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveBudgetLineFromGroup(group.id, line.id)}
                                    className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Add Activity Button */}
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleAddActivityGroup}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow transition-transform hover:scale-105"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  เพิ่มกิจกรรมที่ {activityGroups.length + 1} ในโครงการนี้
                </button>
              </div>

              {/* Grand Total Summary Banner */}
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-5 shadow-lg flex items-center justify-between">
                <div>
                  <span className="text-xs text-white/80 font-medium">
                    รวมงบประมาณทั้งสิ้นของโครงการ (ทุกกิจกรรมรวมกัน):
                  </span>
                  <div className="text-3xl font-black tracking-tight">
                    {grandTotal.toLocaleString()}{' '}
                    <span className="text-base font-normal text-white/80">บาท</span>
                  </div>
                </div>
                <div className="text-right text-xs text-white/80">
                  <div>จำนวนกิจกรรมทั้งหมด: {activityGroups.length} กิจกรรม</div>
                  <div>
                    จำนวนรายการค่าใช้จ่ายรวม:{' '}
                    {activityGroups.reduce((s, g) => s + (g.budgetLines?.length || 0), 0)} รายการ
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW SUMMARY & SIGNERS */}
          {activeStep === 3 && (
            <div className="space-y-5 animate-in fade-in-50 duration-150">
              {/* AI Quality & Compliance Verification Card on Step 3 */}
              <div
                className={`rounded-2xl p-4 border-2 space-y-2.5 text-xs ${
                  aiAuditReport.isReady
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                    : 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className={`w-4 h-4 ${
                        aiAuditReport.isReady ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    />
                    <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                      ผลการตรวจสอบความสมบูรณ์ของโครงการโดย AI (ความพร้อม {aiAuditReport.score}%)
                    </span>
                  </div>
                  {!aiAuditReport.isReady && (
                    <button
                      type="button"
                      onClick={() => {
                        handleAiFillMissingFieldsOnly();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>✨ ให้ AI เติมช่องที่ขาดให้สมบูรณ์ทันที</span>
                    </button>
                  )}
                </div>

                {aiAuditReport.warnings.length > 0 ? (
                  <div className="space-y-1 text-amber-900 dark:text-amber-200">
                    {aiAuditReport.warnings.map((w, i) => (
                      <div key={i} className="flex items-center gap-1.5 font-medium">
                        <span>⚠️</span>
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-emerald-800 dark:text-emerald-300 font-semibold">
                    ✅ ข้อมูลครบถ้วนสมบูรณ์ทั้ง 13 ช่อง (ชื่อโครงการ, กิจกรรม, วัตถุประสงค์, กลุ่มเป้าหมายพร้อมจำนวนคน, ตัวชี้วัด KPI, พื้นที่, ระยะเวลา และตารางงบประมาณตามเกณฑ์ สปสช.)
                  </div>
                )}
              </div>

              {/* Project Overview & Budget Summary Card before final Save */}
              <div className="bg-gradient-to-br from-emerald-50 via-teal-50/70 to-cyan-50/50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-cyan-950/20 border-2 border-emerald-300 dark:border-emerald-800/80 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-200/80 dark:border-emerald-800/60 pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                        ประเภทที่ {categoryNumber}
                      </span>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        รหัส: {projectCode || '-'} • ปีงบประมาณ {fiscalYear}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100">
                      {projectName.trim() || 'ยังไม่ได้ระบุชื่อโครงการ'}
                    </h3>
                    <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-3">
                      <span>
                        หน่วยงานผู้ขอ: <strong className="text-slate-900 dark:text-white">{effectiveOrg || '-'}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        ผู้รับผิดชอบ: <strong className="text-slate-900 dark:text-white">{responsiblePerson || proposerName || '-'}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-emerald-300 dark:border-emerald-700 text-right shadow-2xs shrink-0">
                    <div className="text-[11px] text-slate-500 font-semibold">
                      งบประมาณที่ขอรับสนับสนุนทั้งสิ้น
                    </div>
                    <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                      {grandTotal.toLocaleString()}{' '}
                      <span className="text-xs font-semibold text-slate-500">บาท</span>
                    </div>
                  </div>
                </div>

                {/* Activity Breakdown Table */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span>สรุปรายการกิจกรรมและงบประมาณ ({activityGroups.length} กิจกรรม):</span>
                    <button
                      type="button"
                      onClick={() => setActiveStep(2)}
                      className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                    >
                      ✏️ กลับไปแก้ไขกิจกรรม/ตารางงบประมาณ
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activityGroups.map((g, idx) => {
                      const sub = (g.budgetLines || []).reduce((s, l) => s + (l.total || 0), 0);
                      const validLineCount = (g.budgetLines || []).filter(
                        (l) => Boolean(l.name?.trim()) || (l.total || 0) > 0
                      ).length;
                      return (
                        <div
                          key={g.id || idx}
                          className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                              {g.activityName || `กิจกรรมที่ ${idx + 1}`}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {validLineCount} รายการค่าใช้จ่าย
                            </div>
                          </div>
                          <div className="font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {sub.toLocaleString()} บ.
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 rounded-xl p-4 text-xs text-blue-800 dark:text-blue-300">
                ✍️ <strong>ตรวจสอบรายชื่อผู้ลงนาม 3 ระดับ:</strong> ข้อมูลนี้จะปรากฏในส่วนท้ายของแบบฟอร์ม 13
                คอลัมน์เมื่อสั่งพิมพ์ A4 แนวนอน และส่งออก Word / Excel (สามารถปรับเปลี่ยนเฉพาะโครงการนี้ได้)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* 1. ผู้เสนอ */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <h4 className="font-semibold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      ระดับที่ 1: ผู้เสนอโครงการ
                    </h4>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500 mb-1">
                      เลือกจากรายชื่อผู้เสนอมาตรฐาน:
                    </span>
                    <select
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        if (!isNaN(idx) && KNOWN_PROPOSERS[idx]) {
                          setProposerName(KNOWN_PROPOSERS[idx].name);
                          setProposerTitle(KNOWN_PROPOSERS[idx].title);
                        }
                      }}
                      defaultValue=""
                      className="w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <option value="" disabled>-- เลือกชื่อ-ตำแหน่งผู้เสนอ --</option>
                      {KNOWN_PROPOSERS.map((kp, idx) => (
                        <option key={idx} value={idx}>
                          {kp.name} ({kp.title})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ชื่อ-สกุล ผู้เสนอ
                    </label>
                    <input
                      type="text"
                      value={proposerName}
                      onChange={(e) => setProposerName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      placeholder="เช่น นางสาวปฐมาภรณ์  จันทร์แจ่ม"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ตำแหน่ง
                    </label>
                    <input
                      type="text"
                      value={proposerTitle}
                      onChange={(e) => setProposerTitle(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      placeholder="เช่น ผู้อำนวยการกองสาธารณสุขและสิ่งแวดล้อม"
                    />
                  </div>
                </div>

                {/* 2. ผู้เห็นชอบ */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    <h4 className="font-semibold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      ระดับที่ 2: ผู้เห็นชอบโครงการ
                    </h4>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ชื่อ-สกุล ผู้เห็นชอบ
                    </label>
                    <input
                      type="text"
                      value={endorserName}
                      onChange={(e) => setEndorserName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      placeholder="เช่น นายโชคชัย  รอดรักษา"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ตำแหน่ง
                    </label>
                    <input
                      type="text"
                      value={endorserTitle}
                      onChange={(e) => setEndorserTitle(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      placeholder="เช่น เลขานุการกองทุนฯ ทต.บางเป้า"
                    />
                  </div>
                </div>

                {/* 3. ผู้อนุมัติ */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <h4 className="font-semibold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      ระดับที่ 3: ผู้อนุมัติโครงการ
                    </h4>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ชื่อ-สกุล ผู้อนุมัติ
                    </label>
                    <input
                      type="text"
                      value={approverName}
                      onChange={(e) => setApproverName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      placeholder="เช่น นายละดม  เชื้อช่วย"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      ตำแหน่ง
                    </label>
                    <input
                      type="text"
                      value={approverTitle}
                      onChange={(e) => setApproverTitle(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      placeholder="เช่น ประธานกองทุนฯ ทต.บางเป้า"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Modal Footer (Sequential Step Flow: Save Button only appears on final Step 3) */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {activeStep > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setAiValidationError(null);
                  setActiveStep((prev) => (prev - 1) as any);
                }}
                className="px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                ⬅ ย้อนกลับขั้นตอนที่ {activeStep - 1}
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                ขั้นตอนที่ 1 จาก 3: กรอกชื่อโครงการและเลือกหน่วยงานผู้เสนอ
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>

            {activeStep < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (activeStep === 1) {
                    const errMsg = validateStep1Inputs();
                    if (errMsg) {
                      setAiValidationError(errMsg);
                      return;
                    }
                    setAiValidationError(null);
                    setActiveStep(2);
                  } else if (activeStep === 2) {
                    const err2 = validateStep2Inputs();
                    if (err2) {
                      setAiValidationError(err2);
                      return;
                    }
                    setAiValidationError(null);
                    setActiveStep(3);
                  }
                }}
                className="px-6 py-2.5 text-xs font-extrabold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-md flex items-center gap-2 transition-all hover:scale-[1.01] cursor-pointer"
              >
                <span>
                  {activeStep === 1
                    ? 'ถัดไป: กิจกรรม & ตารางงบประมาณ ➔'
                    : `ถัดไป: ตรวจสอบสรุป & ผู้ลงนาม (${grandTotal.toLocaleString()} บ.) ➔`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-6 py-2.5 text-xs font-extrabold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-md flex items-center gap-2 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>ยืนยันบันทึกแบบเสนอโครงการ ({grandTotal.toLocaleString()} บาท)</span>
              </button>
            )}
          </div>
        </div>

        {/* Template Picker Sub-Modal */}
        {showTemplatePicker && (
          <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Copy className="w-4 h-4 text-emerald-600" />
                  เลือกโครงการแม่แบบปี 2569 เพื่อนำมาแก้ไข
                </h3>
                <button
                  onClick={() => setShowTemplatePicker(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 my-3">
                {existingProjects
                  .filter((p) => p.fiscalYear === '2569')
                  .map((p) => {
                    const actsCount = p.activityGroups?.length || 1;
                    return (
                      <div
                        key={p.id}
                        onClick={() => handleApplyTemplate(p)}
                        className="py-3 px-3 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-xl cursor-pointer transition-colors flex items-center justify-between"
                      >
                        <div className="pr-4">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {p.orderNumber ? `${p.orderNumber}. ` : ''}
                            {p.projectName.split('\n')[0]}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {p.proposingOrg} • ประเภท {p.categoryNumber || 1} • {actsCount} กิจกรรม
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {p.budgetRequested.toLocaleString()} บาท
                          </div>
                          <span className="text-[10px] text-emerald-700 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                            คลิกเพื่อใช้แม่แบบนี้
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-right">
                <button
                  type="button"
                  onClick={() => setShowTemplatePicker(false)}
                  className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
