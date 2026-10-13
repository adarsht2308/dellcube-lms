import React, { useState, useRef, useMemo } from "react";
import toast from "react-hot-toast";
import {
  Upload,
  Download,
  Plus,
  Trash2,
  Edit2,
  FileSpreadsheet,
  Users,
  Building,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useBulkUploadConsigneesMutation,
  useBulkUploadConsignorsMutation,
  useLazyExportConsigneesQuery,
  useLazyExportConsignorsQuery,
  useUpdateCustomerMutation,
} from "@/features/api/Customer/customerApi";
import { getTokenData } from "@/utils/getTokenData";

const PAGE_SIZE_OPTIONS = ["10", "25", "50", "100"];

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components defined OUTSIDE the main component so React never remounts
// them on state changes (would cause search input to lose focus on every key).
// ─────────────────────────────────────────────────────────────────────────────

const SearchBar = ({ value, onChange, placeholder }) => (
  <div className="relative w-full sm:max-w-sm">
    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="pl-8 h-9 text-sm w-full"
    />
  </div>
);

const PaginationBar = ({
  page,
  totalPages,
  pageSize,
  totalFiltered,
  totalAll,
  onPageChange,
  onPageSizeChange,
}) => {
  const from = totalFiltered === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalFiltered);

  return (
    <div className="flex flex-col gap-2 pt-3 border-t border-gray-200 dark:border-gray-700 mt-2">
      {/* entries info */}
      <div className="text-xs text-gray-500 dark:text-gray-400 text-center sm:text-left">
        Showing{" "}
        <span className="font-semibold text-gray-700 dark:text-gray-200">
          {from}–{to}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-gray-700 dark:text-gray-200">
          {totalFiltered}
        </span>
        {totalFiltered !== totalAll && (
          <span className="text-gray-400"> (filtered from {totalAll})</span>
        )}
      </div>

      {/* rows picker + nav */}
      <div className="flex items-center justify-center sm:justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-500 dark:text-gray-400">Rows:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              onPageSizeChange(Number(v));
              onPageChange(1);
            }}
          >
            <SelectTrigger className="h-7 w-16 text-xs px-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((o) => (
                <SelectItem key={o} value={o} className="text-xs">
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => onPageChange(1)}
            disabled={page === 1}
            title="First page"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
            title="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <span className="text-xs px-2 py-0.5 rounded bg-[#FFD249]/20 dark:bg-[#FFD249]/10 text-[#202020] dark:text-[#FFD249] font-medium min-w-[52px] text-center">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => onPageChange(page + 1)}
            disabled={page === totalPages}
            title="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7"
            onClick={() => onPageChange(totalPages)}
            disabled={page === totalPages}
            title="Last page"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

// FormFields is kept as a prop-driven component outside too, receiving formData
// and setFormData as props so it doesn't capture a stale closure.
const FormFields = ({ activeTab, formData, setFormData }) => (
  <div className="space-y-4 py-4">
    <div>
      <Label htmlFor="siteId">
        Site ID{" "}
        {activeTab === "consignees" && <span className="text-red-500">*</span>}
      </Label>
      <Input
        id="siteId"
        placeholder="e.g., MB5979"
        value={formData.siteId}
        onChange={(e) => setFormData((prev) => ({ ...prev, siteId: e.target.value }))}
        className="mt-1.5"
      />
    </div>
    <div>
      <Label htmlFor="name">
        {activeTab === "consignees" ? "Consignee" : "Consignor"} Name{" "}
        <span className="text-red-500">*</span>
      </Label>
      <Input
        id="name"
        placeholder="e.g., WNS CENTAURUS"
        value={formData.name}
        onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
        className="mt-1.5"
      />
    </div>
    <div>
      <Label htmlFor="address">Address</Label>
      <Input
        id="address"
        placeholder="e.g., 123 Main Street, City"
        value={formData.address}
        onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
        className="mt-1.5"
      />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div>
        <Label htmlFor="state">State</Label>
        <Input
          id="state"
          placeholder="e.g., MAHARASHTRA"
          value={formData.state}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, state: e.target.value.toUpperCase() }))
          }
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="city">City</Label>
        <Input
          id="city"
          placeholder="e.g., MUMBAI"
          value={formData.city}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, city: e.target.value.toUpperCase() }))
          }
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="postCode">PostCode / Pincode</Label>
        <Input
          id="postCode"
          placeholder="e.g., 400001"
          value={formData.postCode}
          onChange={(e) => setFormData((prev) => ({ ...prev, postCode: e.target.value }))}
          className="mt-1.5"
        />
      </div>
    </div>
    <div>
      <Label htmlFor="siteCategory">SITE / WAREHOUSE</Label>
      <Input
        id="siteCategory"
        placeholder="e.g., SITE or WAREHOUSE"
        value={formData.siteCategory}
        onChange={(e) =>
          setFormData((prev) => ({ ...prev, siteCategory: e.target.value.toUpperCase() }))
        }
        className="mt-1.5"
      />
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

const ConsigneeConsignorManager = ({
  customerId,
  consignees = [],
  consignors = [],
  onUpdate,
}) => {
  const [activeTab, setActiveTab] = useState("consignees");

  // Search (per tab)
  const [consigneeSearch, setConsigneeSearch] = useState("");
  const [consignorSearch, setConsignorSearch] = useState("");

  // Pagination (per tab)
  const [consigneePage, setConsigneePage] = useState(1);
  const [consignorPage, setConsignorPage] = useState(1);
  const [consigneePageSize, setConsigneePageSize] = useState(10);
  const [consignorPageSize, setConsignorPageSize] = useState(10);

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const fileInputRef = useRef(null);

  const [bulkUploadConsignees, { isLoading: isUploadingConsignees }] =
    useBulkUploadConsigneesMutation();
  const [bulkUploadConsignors, { isLoading: isUploadingConsignors }] =
    useBulkUploadConsignorsMutation();
  const [exportConsignees] = useLazyExportConsigneesQuery();
  const [exportConsignors] = useLazyExportConsignorsQuery();
  const [updateCustomer, { isLoading: isUpdating }] =
    useUpdateCustomerMutation();

  const [formData, setFormData] = useState({
    siteId: "",
    name: "",
    address: "",
    state: "",
    city: "",
    postCode: "",
    siteCategory: "",
  });

  const [csvData, setCsvData] = useState([]);

  // ── Reversed arrays (newest first) with original index preserved ──────────
  // Each entry: { item: <raw record>, originalIndex: <index in prop array> }
  const reversedConsignees = useMemo(
    () => consignees.map((item, i) => ({ item, originalIndex: i })).reverse(),
    [consignees]
  );

  const reversedConsignors = useMemo(
    () => consignors.map((item, i) => ({ item, originalIndex: i })).reverse(),
    [consignors]
  );

  // ── Filtered slices ───────────────────────────────────────────────────────
  const filteredConsignees = useMemo(() => {
    const q = consigneeSearch.trim().toLowerCase();
    if (!q) return reversedConsignees;
    return reversedConsignees.filter(({ item }) =>
      (item.siteId || "").toLowerCase().includes(q) ||
      (item.consignee || "").toLowerCase().includes(q) ||
      (item.address || "").toLowerCase().includes(q) ||
      (item.state || "").toLowerCase().includes(q) ||
      (item.city || "").toLowerCase().includes(q) ||
      (item.postCode || "").toLowerCase().includes(q) ||
      (item.siteCategory || "").toLowerCase().includes(q)
    );
  }, [reversedConsignees, consigneeSearch]);

  const filteredConsignors = useMemo(() => {
    const q = consignorSearch.trim().toLowerCase();
    if (!q) return reversedConsignors;
    return reversedConsignors.filter(({ item }) =>
      (item.siteId || "").toLowerCase().includes(q) ||
      (item.consignor || "").toLowerCase().includes(q) ||
      (item.address || "").toLowerCase().includes(q) ||
      (item.state || "").toLowerCase().includes(q) ||
      (item.city || "").toLowerCase().includes(q) ||
      (item.postCode || "").toLowerCase().includes(q) ||
      (item.siteCategory || "").toLowerCase().includes(q)
    );
  }, [reversedConsignors, consignorSearch]);

  // ── Clamped page numbers ──────────────────────────────────────────────────
  const consigneeTotalPages = Math.max(
    1,
    Math.ceil(filteredConsignees.length / consigneePageSize)
  );
  const consignorTotalPages = Math.max(
    1,
    Math.ceil(filteredConsignors.length / consignorPageSize)
  );
  const safeCeePage = Math.min(consigneePage, consigneeTotalPages);
  const safeCeorPage = Math.min(consignorPage, consignorTotalPages);

  // ── Paginated slices ──────────────────────────────────────────────────────
  const pagedConsignees = useMemo(() => {
    const start = (safeCeePage - 1) * consigneePageSize;
    return filteredConsignees.slice(start, start + consigneePageSize);
  }, [filteredConsignees, safeCeePage, consigneePageSize]);

  const pagedConsignors = useMemo(() => {
    const start = (safeCeorPage - 1) * consignorPageSize;
    return filteredConsignors.slice(start, start + consignorPageSize);
  }, [filteredConsignors, safeCeorPage, consignorPageSize]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const resetForm = () =>
    setFormData({
      siteId: "",
      name: "",
      address: "",
      state: "",
      city: "",
      postCode: "",
      siteCategory: "",
    });

  const getBasePayload = () => {
    const { companyId, branchId } = getTokenData();
    return {
      customerId,
      ...(companyId && { company: companyId }),
      ...(branchId && { branch: branchId }),
    };
  };

  // ── CRUD ──────────────────────────────────────────────────────────────────
  const handleAddNew = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleEdit = (item, originalIndex) => {
    setFormData({
      siteId: item.siteId || "",
      name: activeTab === "consignees" ? (item.consignee || "") : (item.consignor || ""),
      address: item.address || "",
      state: item.state || "",
      city: item.city || "",
      postCode: item.postCode || "",
      siteCategory: item.siteCategory || "",
    });
    setEditingIndex(originalIndex);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (originalIndex) => {
    try {
      if (activeTab === "consignees") {
        const updated = consignees.filter((_, i) => i !== originalIndex);
        await updateCustomer({ ...getBasePayload(), consignees: updated }).unwrap();
        onUpdate({ refetch: true });
        toast.success("Consignee removed successfully");
      } else {
        const updated = consignors.filter((_, i) => i !== originalIndex);
        await updateCustomer({ ...getBasePayload(), consignors: updated }).unwrap();
        onUpdate({ refetch: true });
        toast.success("Consignor removed successfully");
      }
    } catch (error) {
      toast.error("Failed to remove entry");
      console.error(error);
    }
  };

  const handleSaveAdd = async () => {
    try {
      if (activeTab === "consignees") {
        if (!formData.siteId || !formData.name) {
          toast.error("Site ID and Consignee name are required");
          return;
        }
        const newEntry = {
          siteId: formData.siteId,
          consignee: formData.name,
          address: formData.address,
          state: (formData.state || "").toUpperCase(),
          city: (formData.city || "").toUpperCase(),
          postCode: formData.postCode || "",
          siteCategory: (formData.siteCategory || "").toUpperCase(),
        };
        await updateCustomer({
          ...getBasePayload(),
          consignees: [...consignees, newEntry],
        }).unwrap();
        onUpdate({ refetch: true });
        toast.success("Consignee added successfully");
      } else {
        if (!formData.name) {
          toast.error("Consignor name is required");
          return;
        }
        const newEntry = {
          siteId: formData.siteId,
          consignor: formData.name,
          address: formData.address,
          state: (formData.state || "").toUpperCase(),
          city: (formData.city || "").toUpperCase(),
          postCode: formData.postCode || "",
          siteCategory: (formData.siteCategory || "").toUpperCase(),
        };
        await updateCustomer({
          ...getBasePayload(),
          consignors: [...consignors, newEntry],
        }).unwrap();
        onUpdate({ refetch: true });
        toast.success("Consignor added successfully");
      }
      setIsAddModalOpen(false);
      resetForm();
    } catch (error) {
      toast.error(error?.data?.message || "Failed to add entry");
      console.error(error);
    }
  };

  const handleSaveEdit = async () => {
    try {
      if (activeTab === "consignees") {
        if (!formData.siteId || !formData.name) {
          toast.error("Site ID and Consignee name are required");
          return;
        }
        const updated = [...consignees];
        updated[editingIndex] = {
          siteId: formData.siteId,
          consignee: formData.name,
          address: formData.address,
          state: (formData.state || "").toUpperCase(),
          city: (formData.city || "").toUpperCase(),
          postCode: formData.postCode || "",
          siteCategory: (formData.siteCategory || "").toUpperCase(),
        };
        await updateCustomer({ ...getBasePayload(), consignees: updated }).unwrap();
        onUpdate({ refetch: true });
        toast.success("Consignee updated successfully");
      } else {
        if (!formData.name) {
          toast.error("Consignor name is required");
          return;
        }
        const updated = [...consignors];
        updated[editingIndex] = {
          siteId: formData.siteId,
          consignor: formData.name,
          address: formData.address,
          state: (formData.state || "").toUpperCase(),
          city: (formData.city || "").toUpperCase(),
          postCode: formData.postCode || "",
          siteCategory: (formData.siteCategory || "").toUpperCase(),
        };
        await updateCustomer({ ...getBasePayload(), consignors: updated }).unwrap();
        onUpdate({ refetch: true });
        toast.success("Consignor updated successfully");
      }
      setIsEditModalOpen(false);
      setEditingIndex(null);
      resetForm();
    } catch (error) {
      toast.error(error?.data?.message || "Failed to update entry");
      console.error(error);
    }
  };

  const handleExport = async () => {
    try {
      let data;
      if (activeTab === "consignees") {
        const response = await exportConsignees(customerId);
        data = response.data?.consignees || [];
      } else {
        const response = await exportConsignors(customerId);
        data = response.data?.consignors || [];
      }
      if (!data || data.length === 0) {
        toast.error("No data to export");
        return;
      }
      const headers = ["Site ID", "Name", "Address", "State", "City", "PostCode", "Site / Warehouse"];
      const csvContent = [
        headers.join(","),
        ...data.map((item) => {
          const name = activeTab === "consignees" ? item.consignee : item.consignor;
          return `"${item.siteId || ""}","${name || ""}","${item.address || ""}","${item.state || ""}","${item.city || ""}","${item.postCode || ""}","${item.siteCategory || ""}"`;
        }),
      ].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `${activeTab}_${new Date().toISOString().split("T")[0]}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Exported successfully");
    } catch (error) {
      toast.error("Failed to export data");
      console.error(error);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        const rows = text.split("\n").filter((row) => row.trim());
        const parsedData = rows.slice(1).map((row) => {
          const values = [];
          let currentValue = "";
          let insideQuotes = false;
          for (let i = 0; i < row.length; i++) {
            const char = row[i];
            if (char === '"') { insideQuotes = !insideQuotes; }
            else if (char === "," && !insideQuotes) { values.push(currentValue.trim()); currentValue = ""; }
            else { currentValue += char; }
          }
          values.push(currentValue.trim());
          const get = (idx) => (values[idx] || "").trim();
          return {
            siteId: get(0), name: get(1), address: get(2),
            state: get(3).toUpperCase(), city: get(4).toUpperCase(),
            postCode: get(5), siteCategory: get(6).toUpperCase(),
          };
        }).filter((item) => item.name);
        setCsvData(parsedData);
        setIsBulkUploadModalOpen(true);
      } catch (error) {
        toast.error("Failed to parse CSV file");
        console.error(error);
      }
    };
    reader.readAsText(file);
  };

  const handleBulkUpload = async () => {
    if (csvData.length === 0) { toast.error("No data to upload"); return; }
    try {
      if (activeTab === "consignees") {
        const payload = csvData.map((item) => ({
          siteId: item.siteId, consignee: item.name, address: item.address,
          state: (item.state || "").toUpperCase(), city: (item.city || "").toUpperCase(),
          postCode: item.postCode || "", siteCategory: (item.siteCategory || "").toUpperCase(),
        }));
        const response = await bulkUploadConsignees({ customerId, consignees: payload }).unwrap();
        toast.success(response.message || "Bulk upload successful");
        onUpdate({ refetch: true });
      } else {
        const payload = csvData.map((item) => ({
          siteId: item.siteId, consignor: item.name, address: item.address,
          state: (item.state || "").toUpperCase(), city: (item.city || "").toUpperCase(),
          postCode: item.postCode || "", siteCategory: (item.siteCategory || "").toUpperCase(),
        }));
        const response = await bulkUploadConsignors({ customerId, consignors: payload }).unwrap();
        toast.success(response.message || "Bulk upload successful");
        onUpdate({ refetch: true });
      }
      setIsBulkUploadModalOpen(false);
      setCsvData([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      toast.error(error?.data?.message || "Failed to upload data");
      console.error(error);
    }
  };

  const downloadSampleCSV = () => {
    const csvContent = [
      "Site ID,Name,Address,State,City,PostCode,Site / Warehouse",
      '"MB5979","WNS CENTAURUS","123 MAIN STREET","MAHARASHTRA","MUMBAI","400001","SITE"',
      '"3628","SADHANA TOWERS","456 PARK AVENUE","KARNATAKA","BENGALURU","560001","WAREHOUSE"',
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", `sample_${activeTab}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Sample CSV downloaded");
  };

  // ── Render helpers ────────────────────────────────────────────────────────
  const dash = <span className="text-gray-400">—</span>;

  const renderConsigneeRow = ({ item, originalIndex }, visIdx, page, pageSize) => {
    const rowNum = (page - 1) * pageSize + visIdx + 1;
    return (
      <TableRow key={originalIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
        <TableCell className="font-medium">{rowNum}</TableCell>
        <TableCell className="font-mono text-sm">{item.siteId || dash}</TableCell>
        <TableCell>{item.consignee || dash}</TableCell>
        <TableCell className="max-w-xs truncate">{item.address || dash}</TableCell>
        <TableCell>{item.state || dash}</TableCell>
        <TableCell>{item.city || dash}</TableCell>
        <TableCell>{item.postCode || dash}</TableCell>
        <TableCell>{item.siteCategory || dash}</TableCell>
        <TableCell className="text-right">
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}
              onClick={() => handleEdit(item, originalIndex)}>
              <Edit2 className="w-4 h-4 text-blue-600" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}
              onClick={() => handleDelete(originalIndex)}>
              <Trash2 className="w-4 h-4 text-red-600" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  const renderConsignorRow = ({ item, originalIndex }, visIdx, page, pageSize) => {
    const rowNum = (page - 1) * pageSize + visIdx + 1;
    return (
      <TableRow key={originalIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
        <TableCell className="font-medium">{rowNum}</TableCell>
        <TableCell className="font-mono text-sm">{item.siteId || dash}</TableCell>
        <TableCell>{item.consignor || dash}</TableCell>
        <TableCell className="max-w-xs truncate">{item.address || dash}</TableCell>
        <TableCell>{item.state || dash}</TableCell>
        <TableCell>{item.city || dash}</TableCell>
        <TableCell>{item.postCode || dash}</TableCell>
        <TableCell>{item.siteCategory || dash}</TableCell>
        <TableCell className="text-right">
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}
              onClick={() => handleEdit(item, originalIndex)}>
              <Edit2 className="w-4 h-4 text-blue-600" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}
              onClick={() => handleDelete(originalIndex)}>
              <Trash2 className="w-4 h-4 text-red-600" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  const renderMobileCard = ({ item, originalIndex }, visIdx, page, pageSize, nameField) => {
    const rowNum = (page - 1) * pageSize + visIdx + 1;
    return (
      <div key={originalIndex}
        className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 bg-white dark:bg-gray-800">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <div className="text-xs text-gray-500 dark:text-gray-400">#{rowNum}</div>
            <div className="font-mono text-sm font-medium mt-1">{item.siteId || dash}</div>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}
              onClick={() => handleEdit(item, originalIndex)}>
              <Edit2 className="w-4 h-4 text-blue-600" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}
              onClick={() => handleDelete(originalIndex)}>
              <Trash2 className="w-4 h-4 text-red-600" />
            </Button>
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-sm font-medium">{item[nameField] || dash}</div>
          <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
            {item.address || "—"}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {[item.city, item.state, item.postCode, item.siteCategory].filter(Boolean).join(" · ")}
          </div>
        </div>
      </div>
    );
  };

  // ── JSX ───────────────────────────────────────────────────────────────────
  return (
    <Card className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 sm:p-6 border border-gray-200 dark:border-gray-700">
      <Tabs
        value={activeTab}
        onValueChange={(tab) => {
          setActiveTab(tab);
          setConsigneeSearch("");
          setConsignorSearch("");
          setConsigneePage(1);
          setConsignorPage(1);
        }}
        className="w-full"
      >
        {/* ── Top toolbar ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4">
          <TabsList className="grid w-full sm:w-[300px] grid-cols-2">
            <TabsTrigger value="consignees" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <Users className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Consignees</span>
              <span className="sm:hidden">To</span>
              {consignees.length > 0 && (
                <span className="ml-1 inline-flex items-center justify-center rounded-full bg-[#FFD249]/30 text-[#202020] dark:text-[#FFD249] text-[10px] font-bold px-1.5 min-w-[18px]">
                  {consignees.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="consignors" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
              <Building className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Consignors</span>
              <span className="sm:hidden">From</span>
              {consignors.length > 0 && (
                <span className="ml-1 inline-flex items-center justify-center rounded-full bg-[#FFD249]/30 text-[#202020] dark:text-[#FFD249] text-[10px] font-bold px-1.5 min-w-[18px]">
                  {consignors.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Button variant="outline" size="sm" onClick={downloadSampleCSV}
              className="gap-1 sm:gap-2 text-xs sm:text-sm flex-1 sm:flex-none">
              <FileSpreadsheet className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden md:inline">Sample CSV</span>
              <span className="md:hidden">Sample</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}
              className="gap-1 sm:gap-2 text-xs sm:text-sm flex-1 sm:flex-none">
              <Download className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}
              className="gap-1 sm:gap-2 text-xs sm:text-sm flex-1 sm:flex-none">
              <Upload className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden md:inline">Bulk Upload</span>
              <span className="md:hidden">Upload</span>
            </Button>
            <input type="file" ref={fileInputRef} accept=".csv" onChange={handleFileUpload} className="hidden" />
            <Button size="sm" onClick={handleAddNew}
              className="gap-1 sm:gap-2 bg-[#FFD249] hover:bg-[#FFD249]/80 text-[#202020] text-xs sm:text-sm flex-1 sm:flex-none">
              <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Add New</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {/* ════════ CONSIGNEES TAB ════════ */}
        <TabsContent value="consignees" className="mt-4 space-y-3">
          <SearchBar
            value={consigneeSearch}
            onChange={(v) => { setConsigneeSearch(v); setConsigneePage(1); }}
            placeholder="Search by site ID, name, city, state…"
          />

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {pagedConsignees.length === 0 ? (
              <div className="text-center py-8 text-gray-500 border border-gray-200 dark:border-gray-700 rounded-lg">
                {consigneeSearch ? "No consignees match your search." : 'No consignees added yet. Click "Add" to add one.'}
              </div>
            ) : (
              pagedConsignees.map((entry, visIdx) =>
                renderMobileCard(entry, visIdx, safeCeePage, consigneePageSize, "consignee")
              )
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block w-full rounded-lg border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-100 dark:bg-gray-800">
                  <TableHead className="font-semibold">#</TableHead>
                  <TableHead className="font-semibold">Site ID</TableHead>
                  <TableHead className="font-semibold">Consignee Name</TableHead>
                  <TableHead className="font-semibold">Address</TableHead>
                  <TableHead className="font-semibold">State</TableHead>
                  <TableHead className="font-semibold">City</TableHead>
                  <TableHead className="font-semibold">PostCode</TableHead>
                  <TableHead className="font-semibold">Site / Warehouse</TableHead>
                  <TableHead className="text-right font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedConsignees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                      {consigneeSearch ? "No consignees match your search." : 'No consignees added yet. Click "Add New" to add one.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  pagedConsignees.map((entry, visIdx) =>
                    renderConsigneeRow(entry, visIdx, safeCeePage, consigneePageSize)
                  )
                )}
              </TableBody>
            </Table>
          </div>

          <PaginationBar
            page={safeCeePage}
            totalPages={consigneeTotalPages}
            pageSize={consigneePageSize}
            totalFiltered={filteredConsignees.length}
            totalAll={consignees.length}
            onPageChange={setConsigneePage}
            onPageSizeChange={setConsigneePageSize}
          />
        </TabsContent>

        {/* ════════ CONSIGNORS TAB ════════ */}
        <TabsContent value="consignors" className="mt-4 space-y-3">
          <SearchBar
            value={consignorSearch}
            onChange={(v) => { setConsignorSearch(v); setConsignorPage(1); }}
            placeholder="Search by site ID, name, city, state…"
          />

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {pagedConsignors.length === 0 ? (
              <div className="text-center py-8 text-gray-500 border border-gray-200 dark:border-gray-700 rounded-lg">
                {consignorSearch ? "No consignors match your search." : 'No consignors added yet. Click "Add" to add one.'}
              </div>
            ) : (
              pagedConsignors.map((entry, visIdx) =>
                renderMobileCard(entry, visIdx, safeCeorPage, consignorPageSize, "consignor")
              )
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block w-full rounded-lg border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-100 dark:bg-gray-800">
                  <TableHead className="font-semibold">#</TableHead>
                  <TableHead className="font-semibold">Site ID</TableHead>
                  <TableHead className="font-semibold">Consignor Name</TableHead>
                  <TableHead className="font-semibold">Address</TableHead>
                  <TableHead className="font-semibold">State</TableHead>
                  <TableHead className="font-semibold">City</TableHead>
                  <TableHead className="font-semibold">PostCode</TableHead>
                  <TableHead className="font-semibold">Site / Warehouse</TableHead>
                  <TableHead className="text-right font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedConsignors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                      {consignorSearch ? "No consignors match your search." : 'No consignors added yet. Click "Add New" to add one.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  pagedConsignors.map((entry, visIdx) =>
                    renderConsignorRow(entry, visIdx, safeCeorPage, consignorPageSize)
                  )
                )}
              </TableBody>
            </Table>
          </div>

          <PaginationBar
            page={safeCeorPage}
            totalPages={consignorTotalPages}
            pageSize={consignorPageSize}
            totalFiltered={filteredConsignors.length}
            totalAll={consignors.length}
            onPageChange={setConsignorPage}
            onPageSizeChange={setConsignorPageSize}
          />
        </TabsContent>
      </Tabs>

      {/* ── Add Modal ── */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#FFD249]" />
              Add New {activeTab === "consignees" ? "Consignee" : "Consignor"}
            </DialogTitle>
            <DialogDescription>
              Enter the details below to add a new{" "}
              {activeTab === "consignees" ? "consignee" : "consignor"}.
            </DialogDescription>
          </DialogHeader>
          <FormFields activeTab={activeTab} formData={formData} setFormData={setFormData} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)} disabled={isUpdating}>
              Cancel
            </Button>
            <Button onClick={handleSaveAdd} disabled={isUpdating}
              className="bg-[#FFD249] hover:bg-[#FFD249]/80 text-[#202020]">
              {isUpdating ? "Adding…" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Modal ── */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="w-5 h-5 text-blue-600" />
              Edit {activeTab === "consignees" ? "Consignee" : "Consignor"}
            </DialogTitle>
            <DialogDescription>Update the details below.</DialogDescription>
          </DialogHeader>
          <FormFields activeTab={activeTab} formData={formData} setFormData={setFormData} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)} disabled={isUpdating}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isUpdating}
              className="bg-blue-600 hover:bg-blue-700 text-white">
              {isUpdating ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Bulk Upload Preview Modal ── */}
      <Dialog open={isBulkUploadModalOpen} onOpenChange={setIsBulkUploadModalOpen}>
        <DialogContent className="w-[95vw] max-w-[700px] max-h-[85vh] sm:max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFD249]" />
              Bulk Upload Preview
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Review the data before uploading. {csvData.length} record(s) found.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] sm:max-h-[400px] overflow-auto">
            {/* Mobile */}
            <div className="md:hidden space-y-2">
              {csvData.map((item, index) => (
                <div key={index} className="border border-gray-200 dark:border-gray-700 rounded-lg p-2 text-xs">
                  <div className="font-medium mb-1">#{index + 1} - {item.siteId}</div>
                  <div className="font-medium">{item.name}</div>
                  <div className="text-gray-600 dark:text-gray-400 line-clamp-1">{item.address}</div>
                  <div className="text-gray-500 dark:text-gray-400">
                    {[item.state, item.city, item.postCode, item.siteCategory].filter(Boolean).join(" · ")}
                  </div>
                </div>
              ))}
            </div>
            {/* Desktop */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Site ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>PostCode</TableHead>
                    <TableHead>Site / Warehouse</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {csvData.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-mono text-sm">{item.siteId}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell className="max-w-xs truncate">{item.address}</TableCell>
                      <TableCell>{item.state}</TableCell>
                      <TableCell>{item.city}</TableCell>
                      <TableCell>{item.postCode}</TableCell>
                      <TableCell>{item.siteCategory}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" className="w-full sm:w-auto"
              onClick={() => {
                setIsBulkUploadModalOpen(false);
                setCsvData([]);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}>
              Cancel
            </Button>
            <Button onClick={handleBulkUpload}
              disabled={isUploadingConsignees || isUploadingConsignors}
              className="bg-[#FFD249] hover:bg-[#FFD249]/80 text-[#202020] w-full sm:w-auto">
              {isUploadingConsignees || isUploadingConsignors ? "Uploading…" : `Upload ${csvData.length} Record(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default ConsigneeConsignorManager;
