import React, { useId } from "react";
import { Button, Dropdown, Form, Spinner } from "react-bootstrap";
import { useRenderContent } from "../utils/ContentUtils";

const SearchRenderer = ({ search, selectOptions = {} }) => {
	const renderContent = useRenderContent();
	const id = useId();
	const { config, searchKey, searchTerm } = search;
	const partStyle = config.tableName === "part" || config.tableName === "inventory";
	const emailStyle = config.tableName === "admin/email-transactions";
	const orderStyle = config.tableName === "admin/orders";
	const contentKeys = {
		toggle: partStyle ? "search.togglesearch" : "search.toggle",
		clear: partStyle ? "search.clearsearch" : "search.clear",
		submit: partStyle ? "search.searchsubmit" : "search.submit",
		strict: partStyle ? "search.strictsearch" : emailStyle ? "label.strict_search" : "search.strict",
		inverted: partStyle ? "search.invertedsearch" : emailStyle ? "label.inverted_search" : "search.inverted",
		priceMax: orderStyle ? "label.max_total_price" : "search.maxprice",
		priceMin: orderStyle ? "label.min_total_price" : "search.minprice"
	};
	const text = (name, fallback) => renderContent(`${config.contentPrefix}.${contentKeys[name] || `search.${name}`}`, fallback);
	const filterLabels = {
		priceMax: orderStyle ? "Max total price" : "Max price",
		priceMin: orderStyle ? "Min total price" : "Min price",
		availableMax: "Max available",
		availableMin: "Min available"
	};
	const options = selectOptions[searchKey];
	const searchStatus = search.loading ? "loading-search" : (search.data.length === 0 ? "no-data-search" : ( search.searchActive ? "active-search" : "default-search"));
	return (
		<>
			<div className="search-controls">
				<div className="visually-hidden" role="status" aria-live="polite">
					{search.loading
						? text("loading", "Loading...")
						: search.searchActive
							? `${search.data.length} ${text("results", "result(s)")}`
							: ""}
				</div>
				<Button type="button" onClick={search.toggle}>{text("toggle", "Toggle search")}</Button>
				<Button type="button" onClick={search.clear} disabled={!search.canClear}>{text("clear", "Clear search")}</Button>
				{(search.searchActive || search.loading) && 
					<div className={`search-status-box ${searchStatus}`}>
						{search.searchActive && <span className="search-active">{text("active", "Search active")}</span>}
						<div>
							{search.loading
								? (<Spinner animation="border" size="sm" className="me-2 search-spinner" aria-hidden="true" />)
								: search.searchActive && `${search.data.length} ${text("results", "result(s)")}`}
						</div>
					</div>
					
				}
			</div>

			{search.searchToggle && (
				<div className="searchForm">
					<Form className="bg-opaque" onSubmit={search.submit} style={{ width: "400px", maxWidth: "100%" }} aria-busy={search.loading}>
						<Dropdown>
							<Dropdown.Toggle variant="success" id={`${id}-field`}>{searchKey}</Dropdown.Toggle>
							<Dropdown.Menu>
								{search.fields.map((key) => (
									<Dropdown.Item key={key} active={key === searchKey} onClick={() => search.changeField(key)}>{key}</Dropdown.Item>
								))}
							</Dropdown.Menu>
						</Dropdown>

						<Form.Group className="mb-3" controlId={`${id}-term`}>
							<Form.Label>{searchKey}</Form.Label>
							{options ? (
								<Form.Select name={searchKey} value={searchTerm[searchKey] ?? ""} onChange={search.changeTerm}>
									<option value="">{text("none", "None")}</option>
									{Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
								</Form.Select>
							) : (
								<Form.Control type="text" name={searchKey} value={searchTerm[searchKey] ?? ""} onChange={search.changeTerm} />
							)}
						</Form.Group>

						{["strict", "inverted"].map((name) => (
							<Form.Group className="mb-3" key={name}>
								<Form.Check type="checkbox" id={`${id}-${name}`} name={name}
									label={text(name, name === "strict" ? "Strict search" : "Inverted search")}
									checked={Boolean(searchTerm[name])} onChange={search.changeTerm} />
							</Form.Group>
						))}

						{config.filters.map((name) => (
							<Form.Group className="mb-3" controlId={`${id}-${name}`} key={name}>
								<Form.Label>{text(name, filterLabels[name])}</Form.Label>
								<Form.Control type="number" min="0" step={name.startsWith("price") ? "0.01" : "1"}
									name={name} value={searchTerm[name] ?? ""} onChange={search.changeTerm} />
							</Form.Group>
						))}

						<Button style={{ width: "40%" }} type="submit" disabled={search.loading}>{text("submit", "Search")}</Button>
						<Button style={{ width: "40%" }} type="button" onClick={search.clear} disabled={!search.canClear}>{text("clear", "Clear search")}</Button>
					</Form>
					<br />
				</div>
			)}
		</>
	);
};

export default SearchRenderer;