import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Container, Table, Form, CloseButton, Dropdown, Alert } from "react-bootstrap";
import { CiDesktopMouse1 } from "react-icons/ci";
import { useSelector, useDispatch } from "react-redux";
import { addToShoppingCart, removeFromShoppingCart, clearShoppingCart } from "../redux/shoppingCartSlice";
import { addToCompletedBuild, removeFromCompletedBuild, clearCompletedBuild } from "../redux/wizardSlice";
import { useAuth, useError } from "../utils/Contexts";
import { FaChevronUp, FaChevronDown, FaAngleDoubleLeft, FaAngleDoubleRight, FaAngleLeft, FaAngleRight } from "react-icons/fa";
import { useRenderContent } from "../utils/ContentUtils";
import { useSearch } from "../utils/SearchUtils";
import SearchRenderer from "./SearchRenderer";

const UsedPartsBrowse = ({ fetchDynamicData, fetchDataAmount, postDynamicData, updateDynamicData, fetchSearchData, deleteDynamicData }) => {
	const renderContent = useRenderContent();
    const { displayError } = useError();
	const { currentUser } = useAuth();
	const formFieldsDefault = {
		PartTypeID: "",
		Name: "",
		Manufacturer: "",
		ModelNumber: "",
		SerialNumber: "",
		Price: "",
		Available: "",
		AdditionalDetails: ""
	};
	const [selectedPart, setSelectedPart] = useState("");
	const [currentOperation, setCurrentOperation] = useState("");
	const [formFields, setFormFields] = useState(formFieldsDefault);
	const [orderBy, setOrderBy] = useState([]);
	const search = useSearch({
		type: "inventory",
		orderBy,
		fetchDynamicData,
		fetchSearchData,
		fetchDataAmount
	});

	const { data: parts, page, setPage, totalPages, refresh: refreshData } = search;
	const shoppingCart = useSelector((state) => state.shoppingCart.shoppingCart);
	const completedBuild = useSelector((state) => state.wizard.completedBuild);
	const dispatch = useDispatch();

	const partTypeMapping = {
		1: 'Chassis',
		2: 'Cpu',
		3: 'Cpu cooler',
		4: 'Gpu',
		5: 'Memory',
		6: 'Motherboard',
		7: 'Psu',
		8: 'Storage'
	};

	const partTypeIDMapping = {
		1: "chassis",
		2: "cpu",
		3: "cpu_cooler",
		4: "gpu",
		5: "memory",
		6: "motherboard",
		7: "psu",
		8: "storage"
	};

	const formatString = str => str.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, c => c.toUpperCase());

	const handleAddToCart = (item) => {
		const newItem = {
			...item,
			table: "usedParts",
			quantity: 1 // Set default quantity to 1
		};
		dispatch(addToShoppingCart(newItem));
	};

	const handleAddToCompletedBuild = (item) => {
		const table = partTypeIDMapping[item.PartTypeID];

		if (!table) {
			displayError("Unknown used part type");
			return;
		}

		dispatch(addToCompletedBuild({
			table: table,
			partData: {
				...item,
				table: "usedParts"
			}
		}));
	};

	const handlePageChange = (newPage) => {
		setPage(newPage);
	};

	const handlePageOverride = (event) => {
		let pageNum = parseInt(event.target.value, 10);

		if (pageNum < 1) {
			pageNum = totalPages;
		}
		if (pageNum > totalPages) {
			pageNum = 1;
		}
		setPage(pageNum);
	};

	const handleSelectPart = (part, operation) => {
		setFormFields({});
		setCurrentOperation(operation);
		setSelectedPart(part);
		window.scrollTo(0, 180);
	};

	const handleAddPart = (operation) => {
		setFormFields(formFieldsDefault);
		setCurrentOperation(operation);
	};


	const closeForm = () => {
		setFormFields(formFieldsDefault);
		setCurrentOperation(null);
		setSelectedPart(null);
	};

	const handleOrderBy = (column) => {
		setOrderBy((prevFields) => {
			const exists = prevFields.find((item) => item.column === column);
			if (exists) {
				if (exists.column === column && exists.direction === "desc") {
					return prevFields.map((item) => (item.column === column ? { ...item, direction: "asc" } : item));
				} else if (exists.column === column && exists.direction === "asc") {
					return prevFields.filter((item) => item.column !== column);
				} else {
					return prevFields.map((item) => (item.column === column ? { ...item, direction: "desc" } : item));
				}
			} else {
				return [...prevFields, { column, direction: "desc" }];
			}
		});
	};

	const renderSortIcon = (column) => {
		const orderItem = orderBy.find((item) => item.column === column);
		if (orderItem) {
			if (orderItem.direction === "asc") {
				return <FaChevronUp />;
			} else if (orderItem.direction === "desc") {
				return <FaChevronDown />;
			} else {
				return "";
			}			
		}
		return "";
	};


	const handleInputChange = (event) => {		
		setFormFields((prevFields) => ({
			...prevFields,
			[event.target.name]: event.target.value,
		}));

		if (event.target.name === "PartID") {
			let partId = parseInt(event.target.value, 10);

			if (partId < parts[0].PartID) {
				partId = parts[parts.length - 1].PartID;
			}
			if (partId > parts[parts.length - 1].PartID) {
				partId = parts[0].PartID;
			}

			let selectedPart = parts.find((part) => part.PartID === partId);
			console.log(selectedPart);
			if (selectedPart === undefined || typeof selectedPart !== "object" || typeof selectedPart === "undefined") {
				selectedPart = {
					PartID: partId,
					Name: "Not a part",
					Error: "Invalid part: Inventory part with the PartID does not exist"
				};
			}
			setCurrentOperation("view");
			setSelectedPart(selectedPart);
		}
	};

	const handleSubmit = async (event) => {
		event.preventDefault();

		try {
			const submittedFields = { ...formFields };

			if (typeof submittedFields.AdditionalDetails === "string") {
				submittedFields.AdditionalDetails = submittedFields.AdditionalDetails.trim() || null;
			}

			let success = false;

			if (currentOperation === "add") {
				success = await postDynamicData(submittedFields, "inventory/add");
			} else if (currentOperation === "modify") {
				success = await updateDynamicData(submittedFields, "inventory/update", null, selectedPart.PartID);
			} else if (currentOperation === "delete") {
				success = await deleteDynamicData("inventory/delete", null, selectedPart.PartID);
			} else {
				console.error("No valid part operation for submission");
				displayError("No valid part operation for submission");
			}

			if (success) {
				const operationMessages = {
					add: "added",
					modify: "modified",
					delete: "deleted"
				};

				refreshData();
				closeForm();
				displayError(`Item ${operationMessages[currentOperation] || "invalid operation"} successfully!`, "success");
			}
		} catch (error) {
			displayError(error);
			console.error(error);
		}
	};

	const renderAdditionalDetailsInput = (value) => (
		<Form.Control
			as="textarea"
			rows={4}
			name="AdditionalDetails"
			value={value}
			placeholder={renderContent("usedparts.form.additionaldetails", "Additional details")}
			aria-label={renderContent("usedparts.form.additionaldetails", "Additional details")}
			onChange={handleInputChange}
		/>
	);

	const renderPartModification = () => {
		if (currentUser && currentUser.RoleID === 4 && selectedPart && currentOperation === "modify") {
			return (
				<div id="partform" className="partform d-flex justify-content-center align-items-center">
					<Form onSubmit={handleSubmit} className="adminForm border rounded shadow p-4 bg-opaque">
						<div className="d-flex justify-content-end mb-3">
							<CloseButton onClick={() => closeForm()} />
						</div>
						<h4 className=" mb-3">Modify part</h4>
						{Object.keys(selectedPart).map((key, index) => (
							<ul key={index}>
									<b>{key}</b>:{" "}
									{key === "PartID" ? (
										selectedPart[key]
									) : key === "PartTypeID" ? (
										<Form.Group className="mb-3">
											<Form.Select 
												value={formFields.PartTypeID || selectedPart.PartTypeID}
												name="PartTypeID"
												onChange={handleInputChange}>
												<option value="">
													None
												</option>
												{Object.keys(partTypeMapping).map((k) => (
													<option
														key={k}
														value={k}
													>
														{renderContent(`usedparts.table.parttype${k}`, partTypeMapping[k])}
													</option>
												))}
											</Form.Select>
										</Form.Group>
									) : key === "AdditionalDetails" ? (
										<Form.Group className="mb-3">
											{renderAdditionalDetailsInput(formFields[key] ?? selectedPart[key] ?? "")}
										</Form.Group>
									) : key === "Price" ? (
										<Form.Group className="mb-3">
											<Form.Control
												type="number"
												step={0.01}
												min={0}
												placeholder={selectedPart[key]}
												name={key}
												onChange={handleInputChange}
											/>
										</Form.Group>
									) : (
										<Form.Group className="mb-3">
											<Form.Control
												type="text"
												placeholder={selectedPart[key]}
												name={key}
												onChange={handleInputChange}
											/>
										</Form.Group>
									)}
							</ul>
						))}
						<Button variant="primary" type="submit">
							{renderContent("usedparts.table.buttonmodifypart", "Modify part")}
						</Button>
					</Form>
				</div>
			);
		}
	};

	const renderPartDeletion = () => {
		if (currentUser && currentUser.RoleID === 4 && selectedPart && currentOperation === "delete") {
			return (
				<div id="partform" className="partform d-flex justify-content-center align-items-center">
					<Form onSubmit={handleSubmit} className="adminForm border rounded shadow p-4 bg-opaque">
						<div className="d-flex justify-content-end mb-3">
							<CloseButton onClick={() => closeForm()} />
						</div>
						<h4 className=" mb-3">{renderContent("usedparts.deletepart.title", "Are you sure you want to delete this part from the inventory?")}</h4>
							<ul>
								<p><b>Part type:</b> {partTypeMapping[selectedPart.PartTypeID]} </p>
								<p><b>ID:</b> {selectedPart.PartID} </p>
								<p><b>Name:</b> {selectedPart.Name} </p>
								<p><b>Serial number:</b> {selectedPart.SerialNumber} </p>
							</ul>
						<Button variant="primary" type="submit">
							{renderContent("usedparts.deletepart.buttonyes", "Yes")}
						</Button>						
						<Button variant="primary" style={{"background-color": "#990000"}} onClick={() => closeForm()}>
							{renderContent("usedparts.deletepart.buttonno", "No")}
						</Button>
					</Form>
				</div>
			);
		}
	};

	const renderBasedOnPart = () => {
		if (selectedPart && currentOperation === "view") {
			return (
				<div id="partform" className="partform d-flex justify-content-center align-items-center">
					<Form className="adminForm border rounded shadow p-4 bg-opaque">
						<div className="d-flex justify-content-end mb-3">
							<CloseButton onClick={() => closeForm()} />
						</div>
						<h4 className=" mb-3">Part details</h4>
						{Object.keys(selectedPart).map((key, index) => (
							<ul key={index}>
								<li>
									<b>{key}</b>:{" "}
									<span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
										{selectedPart[key]}
									</span>
								</li>
							</ul>
						))}
						<Button className="user-select-button" onClick={() => handleAddToCart(selectedPart)}>
							{renderContent("usedparts.table.buttonaddtocart", "Add to Cart")}
						</Button>
					</Form>
				</div>
			);
		}
	};

	const renderPartViewAlert = () => {
		if (!currentOperation || !selectedPart) {
			return (
				<div className="userChangePrompt">
					<Alert>
						<CiDesktopMouse1 /> {renderContent("usedparts.choicealert.selectpart", "Select a part to view or add to cart.")} {currentUser && currentUser.RoleID === 4 && (renderContent("usedparts.choicealert.admin", "As admin you are able to modify details."))}
					</Alert>
				</div>
			);
		}
	}

	const renderAdminButtons = (part) => {
		if (currentUser && currentUser.RoleID === 4) {
			return (
				<>
					<Button className="user-select-button" onClick={() => handleSelectPart(part, "delete")}>
						{renderContent("usedparts.table.buttondeletepart", "Delete part")}
					</Button>
					<Button className="user-select-button" onClick={() => handleSelectPart(part, "modify")}>
						{renderContent("usedparts.table.buttonmodifypart", "Modify part")}
					</Button>
				</>
			);
		}
		
	};

const renderAddForm = () => {
	if (currentUser && currentUser.RoleID === 4 && currentOperation !== "add") {
		return (
			<Button className="user-select-button" onClick={() => handleAddPart("add")}>
				Add new part
			</Button>
		);
	} else if (currentUser && currentUser.RoleID === 4 && currentOperation === "add") {
		return (
			<div id="partform" className="partform d-flex justify-content-center align-items-center">
				<Form onSubmit={handleSubmit} className="adminForm border rounded shadow p-4 bg-opaque">
					<div className="d-flex justify-content-end mb-3">
						<CloseButton onClick={() => closeForm()} />
					</div>
					<h4 className="mb-3">Add part</h4>
					{Object.entries(formFields).map(([key, value]) => 
						<Form.Group key={key} className="mb-3">
						{key === "PartTypeID" ? (
							<Form.Select key={key} name="PartTypeID" value={formFields.PartTypeID} onChange={handleInputChange}>
								<option value="">Select part type</option>
								{partTypeIDMapping && Object.keys(partTypeIDMapping).length > 0 ? (
									Object.entries(partTypeIDMapping).map(([k, v]) => (
										<option key={k} value={k}>
											{renderContent(`usedparts.table.parttype${k}`, partTypeMapping[k])}
										</option>
									))
								) : (
									<option value="">No part types available</option>
								)}
							</Form.Select>
						) : key === "AdditionalDetails" ? (
							renderAdditionalDetailsInput(value)
						) : key === "Price" ? (
							<Form.Control
								key={key}
								type="number"
								step={0.01}
								min={0}
								placeholder={`Enter new ${formatString(key)}`}
								name={key}
								value={value}
								onChange={handleInputChange}
							/>
						) : (
							<Form.Control
								key={key}
								type="text"
								placeholder={`Enter new ${formatString(key)}`}
								name={key}
								value={value}
								onChange={handleInputChange}
							/>
						)}
						</Form.Group>
					   )}
						
					<Button variant="primary" type="submit">
						{renderContent("usedparts.body.buttonaddnewpart", "Add part to inventory")}
					</Button>
				</Form>
			</div>
		);
	}
};

	const renderPagination = () => {
		return (
			<>
				<div className="paginationButtons">
					<Button onClick={() => handlePageChange(1)} disabled={page === 1}>
						<FaAngleDoubleLeft />
					</Button>

					<Button onClick={() => handlePageChange(page - 1)} disabled={page === 1}>
						<FaAngleLeft />
					</Button>
					<h3>
						<input
								type="number"
								step="1"
								min="1"
								max={totalPages}
								value={page}
								onChange={handlePageOverride}
								className="pagination-override"
							/> / {totalPages}
					</h3>
					<Button onClick={() => handlePageChange(page + 1)} disabled={page === totalPages}>
						<FaAngleRight />
					</Button>

					<Button onClick={() => handlePageChange(totalPages)} disabled={page === totalPages}>
						<FaAngleDoubleRight />
					</Button>
				</div>
			</>
		);
	};

	const renderParts = () => {
		if (Array.isArray(parts) && parts.length > 0) {
			return (
				<>
					{parts.map((part) => (
						<tr key={part.PartID}>
							<td> {part.PartID}</td>
							<td> {part.Name || "Unknown Name"}</td>
							<td> {part.Price || "N/A"} €</td>
							<td> {renderContent(`usedparts.table.parttype${part.PartTypeID}`, "Unknown type")}</td> 
							<td>
								{renderAdminButtons(part)}
								<Button className="user-select-button" onClick={() => handleSelectPart(part, "view")}>
									{renderContent("usedparts.table.buttonviewpart", "View part")}
								</Button>
								<Button className="user-select-button" onClick={() => handleAddToCart(part)}>
									{renderContent("usedparts.table.buttonaddtocart", "Add to Cart")}
								</Button>
							</td>
						</tr>
					))}
				</>
			);
		} else {
		return <h3>No parts available</h3>;  
		}
	};

    return (
		<div>
		<h1>Used Parts</h1>
		{renderPartViewAlert()}
		{renderBasedOnPart()}
		{renderPartModification()}
		{renderPartDeletion()}
		{renderAddForm()}
		<SearchRenderer search={search} selectOptions={{ PartTypeID: partTypeMapping }} />
		{renderPagination()}
		<Table responsive="md" hover bordered className="table-striped">
			<thead>
				<tr>
					<th className="order-by" onClick={() => handleOrderBy("PartID")}>{renderContent("usedparts.table.headerid", "ID")} {renderSortIcon("PartID")}</th>
					<th className="order-by" onClick={() => handleOrderBy("Name")}>{renderContent("usedparts.table.headername", "Name")} {renderSortIcon("Name")}</th>
					<th className="order-by" onClick={() => handleOrderBy("Price")}>{renderContent("usedparts.table.headerprice", "Price")} {renderSortIcon("Price")}</th>
					<th className="order-by" onClick={() => handleOrderBy("PartTypeID")}>{renderContent("usedparts.table.headerparttype", "Part Type")} {renderSortIcon("PartTypeID")}</th>
					<th>{renderContent("usedparts.table.headeractions", "Actions")}</th>
 

				</tr>
			</thead>
			<tbody>{renderParts()}</tbody>
		</Table>

        </div>
    );
};

export default UsedPartsBrowse;
