import React, { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Container, Button, Image, CloseButton, ListGroup, Form, Modal } from "react-bootstrap";
import {
	addToShoppingCart,
	removeFromShoppingCart,
	removeOneFromShoppingCart,
	clearShoppingCart
} from "../redux/shoppingCartSlice";
import PaymentForm from "./PaymentForm.js";
import { usePayment, useError, useAuth } from "../utils/Contexts";
import { useRenderContent } from "../utils/ContentUtils";
import { useNavigate, Link } from "react-router-dom";
import { useOrderTerms } from "../utils/TermsUtils";
import { TermsContent } from "./Terms";

const emptyCheckoutAddress = () => ({
	Street: "",
	City: "",
	State: "",
	PostalCode: "",
	Country: "FI"
});

const createCheckoutFields = (addresses = null) => {
	const billing = addresses?.find((address) => address.AddressTypeID === 1);
	const shipping = addresses?.find((address) => address.AddressTypeID === 2);

	return {
		UseSameAddress: !(billing && shipping),
		ShippingSource: shipping ? "shipping" : billing ? "billing" : "manual",
		BillingSource: billing ? "billing" : "manual",
		ShippingAddress: emptyCheckoutAddress(),
		BillingAddress: emptyCheckoutAddress(),
		SaveShippingAddress: addresses !== null && !billing && !shipping,
		SaveBillingAddress: false,
		currentPassword: ""
	};
};

const getCheckoutAddressData = (fields) => {
	const manualShipping = fields.ShippingSource === "manual";
	const manualBilling = fields.UseSameAddress ? manualShipping : fields.BillingSource === "manual";
	const saveShipping = manualShipping && fields.SaveShippingAddress;
	const saveBilling = manualBilling && fields.SaveBillingAddress;

	return {
		AddressMode: fields.UseSameAddress && !manualShipping ? fields.ShippingSource : "default",
		ShippingAddress: manualShipping ? fields.ShippingAddress : undefined,
		BillingAddress: manualBilling
			? (fields.UseSameAddress ? fields.ShippingAddress : fields.BillingAddress)
			: undefined,
		SaveShippingAddress: saveShipping,
		SaveBillingAddress: saveBilling,
		currentPassword: saveShipping || saveBilling ? fields.currentPassword : undefined
	};
};

const ShoppingCart = ({ fetchDynamicData, postDynamicData, updateDynamicData }) => {
	const renderContent = useRenderContent();
    const { displayError } = useError();
    const { clientSecret, setClientSecret } = usePayment();
	const shoppingCart = useSelector((state) => state.shoppingCart.shoppingCart);
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const cartItems = Object.values(shoppingCart);
	const cartEntries = Object.entries(shoppingCart);
	const [chosenPart, setChosenPart] = useState("");
	const [formFields, setFormFields] = useState(() => createCheckoutFields());
	const [showPaymentForm, setShowPaymentForm] = useState(false);
	const [showConfirmOrder, setShowConfirmOrder] = useState(false);
	const [currentOrder, setCurrentOrder] = useState(null);
	const { currentUser, isLoading } = useAuth();
	const customerUserId = currentUser?.RoleID === 2 ? currentUser.UserID : null;
	const [addresses, setAddresses] = useState(null);
	const [addressesLoading, setAddressesLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const addressFormRef = useRef(null);
	const {
		document: termsDocument,
		loading: termsLoading,
		error: termsError,
		reload: reloadTerms
	} = useOrderTerms();

	const [acceptedTermsVersion, setAcceptedTermsVersion] = useState("");
	const [showTerms, setShowTerms] = useState(false);

	const termsAccepted = Boolean(
		termsDocument && acceptedTermsVersion === termsDocument.Version
	);

	useEffect(() => {
		setAcceptedTermsVersion("");
	}, [customerUserId]);

	useEffect(() => {
		let active = true;
		setAddresses(null);
		setFormFields(createCheckoutFields());

		if (!customerUserId) {
			setAddressesLoading(false);
			return;
		}

		setAddressesLoading(true);
		const loadAddresses = async () => {
			try {
				const data = await fetchDynamicData(null, "profile/addresses", null);
				if (!Array.isArray(data)) throw new Error("Could not load saved addresses");

				if (active) {
					setAddresses(data);
					setFormFields(createCheckoutFields(data));
				}
			} catch (error) {
				if (active) displayError(error);
			} finally {
				if (active) setAddressesLoading(false);
			}
		};

		loadAddresses();
		return () => { active = false; };
	}, [customerUserId, fetchDynamicData, displayError]);

	const savedBilling = addresses?.find((address) => address.AddressTypeID === 1);
	const savedShipping = addresses?.find((address) => address.AddressTypeID === 2);
	const addressData = getCheckoutAddressData(formFields);

	const shippingAddress = formFields.ShippingSource === "manual" ? formFields.ShippingAddress
		: formFields.ShippingSource === "shipping" ? savedShipping : savedBilling;
	const billingAddress = formFields.UseSameAddress ? shippingAddress
		: formFields.BillingSource === "manual" ? formFields.BillingAddress : savedBilling;

	const addressControlsDisabled = submitting || showPaymentForm || showConfirmOrder;

	const checkoutDisabled =
		isLoading ||
		!customerUserId ||
		addressesLoading ||
		addresses === null ||
		!shippingAddress ||
		!billingAddress ||
		addressControlsDisabled ||
		!termsAccepted;

	const changeAddressSource = (field, value) => {
		setFormFields((previous) => ({
			...previous,
			[field]: value,
			SaveShippingAddress: field === "ShippingSource" ? false : previous.SaveShippingAddress,
			SaveBillingAddress: field === "BillingSource" || previous.UseSameAddress ? false : previous.SaveBillingAddress,
			currentPassword: ""
		}));
	};

	const changeSameAddress = (checked) => {
		setFormFields((previous) => {
			const shippingSource = !checked && previous.ShippingSource === "billing" ? "manual" : previous.ShippingSource;

			return {
				...previous,
				UseSameAddress: checked,
				ShippingSource: shippingSource,
				SaveShippingAddress: shippingSource === "manual" && previous.SaveShippingAddress,
				SaveBillingAddress: false,
				currentPassword: ""
			};
		});
	};

	const changeManualAddress = (role, field, value) => {
		setFormFields((previous) => ({
			...previous,
			[role]: { ...previous[role], [field]: value }
		}));
	};

	const changeSaveAddress = (field, checked) => {
		setFormFields((previous) => {
			const next = { ...previous, [field]: checked };

			if (!next.SaveShippingAddress && !next.SaveBillingAddress) {
				next.currentPassword = "";
			}

			return next;
		});
	};

	const formatAddress = (address) => [
		address?.Street,
		[address?.PostalCode, address?.City].filter(Boolean).join(" "),
		address?.State,
		address?.Country
	].filter(Boolean).join(", ");

	const sortingId = (key) => parseInt(key.split('_')[1], 10);
	const usedPartsItems = cartEntries
		.filter(([partKey, partVal]) => partVal.table === "usedParts");
	const otherItems = cartEntries
		.filter(([partKey, partVal]) => partVal.table !== "usedParts");

	const orderedItems = otherItems.sort(([keyA, partValA], [keyB, partValB]) => {
		if (partValA.table === partValB.table) {
			return sortingId(keyA) - sortingId(keyB);
		} else {
			return partValA.table.localeCompare(partValB.table);
		}
	});

	const sortedItems = [...usedPartsItems, ...orderedItems];
	const allCurrentItems = sortedItems.map(item => item[1]);

	//console.log(sortedItems.map(item => item[1].Price || item[1].totalPrice));

	const totalPrice = sortedItems.map(item => item[1])
		.filter(i => i && i.Price || i.totalPrice) // Filter out non-component entries
		.reduce((acc, i) => acc + (parseFloat(i.Price || i.totalPrice) || 0) * parseInt(i.quantity || 1), 0);

	const vatPrice = parseFloat(totalPrice * 1.255);
	const processingFee = parseFloat(totalPrice < 2000 ? totalPrice * 0.1 : 200);

	const handleAddToCart = (item) => {
		const newItem = {
			...item,
			table: "part",
			quantity: 1 // Set default quantity to 1
		};
		dispatch(addToShoppingCart(newItem));
	};

	const handleRemoveFromCart = (itemId) => {
		dispatch(removeFromShoppingCart(itemId));
	};

	const handleRemoveOneFromCart = (itemId) => {
		dispatch(removeOneFromShoppingCart(itemId));
	};

	const handleClearCart = () => {
		dispatch(clearShoppingCart());
	};
	
	const toggleChoosePart = (newChoice) => {
		if (chosenPart === newChoice) {
			setChosenPart("");
		} else {
			setChosenPart(newChoice);
		}
	};

	const handleSubmit = async (payment) => {
		if (checkoutDisabled || !addressFormRef.current?.reportValidity()) return;
		setSubmitting(true);

		try {
			const paymentData = await postDynamicData({
				...addressData,
				TotalPrice: totalPrice,
				Items: allCurrentItems,
				OrderOnly: payment === "nopayment",
				TermsAccepted: termsAccepted,
				TermsVersion: termsDocument.Version,
				TermsLanguage: termsDocument.Language
			}, "orders/add");

			if (paymentData && paymentData.clientSecret && paymentData.id) {
				if (Array.isArray(paymentData.profileAddresses)) {
					setAddresses(paymentData.profileAddresses);
					displayError(
						renderContent("shoppingcart.message.addresses_saved", "Addresses saved to your profile."),
						"success"
					);
				}

				setFormFields((previous) => ({
					...previous,
					SaveShippingAddress: false,
					SaveBillingAddress: false,
					currentPassword: ""
				}));

				setClientSecret(paymentData.clientSecret);
				setCurrentOrder(paymentData.id);
				if (payment === "payment") setShowPaymentForm(true);
				if (payment === "nopayment") setShowConfirmOrder(true);
			} else {
				throw new Error("Could not initiate payment. No client secret received!");
			}
		} catch (error) {
			setAcceptedTermsVersion("");
			reloadTerms();
			displayError(error);
			console.error(error);
		} finally {
			setSubmitting(false);
		}
	};

	const handlePaymentResult = async (transactionId, stripeMessage = "") => {
		try {
			const result = await updateDynamicData(
				{ TransactionID: transactionId },
				`orders/update/${currentOrder}/verify`
			);

			if (!["paid", "unpaid", "failed"].includes(result?.PaymentStatus)) {
				throw new Error("Could not confirm the order's payment status.");
			}

			const failed = result.PaymentStatus === "failed";
			displayError(
				failed && stripeMessage ? `${stripeMessage} ${result.message}` : result.message,
				failed ? "error" : "success"
			);

			setShowPaymentForm(false);
			setShowConfirmOrder(false);
			setClientSecret(null);
			setCurrentOrder(null);
			handleClearCart();
			navigate("/profile");
		} catch (error) {
			displayError(error);
		}
	};
	
	const cancelPayment = () => {
		setShowPaymentForm(false);
	};	

	const cancelOrder = () => {
		setShowConfirmOrder(false);
	};
	
	const formatString = str => str.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, c => c.toUpperCase());

	const renderNestedObject = (nestedObj) => {
		return (
			<ListGroup>
				{Object.entries(nestedObj).map(([key, value], idx) => (
					<ListGroup.Item key={idx}>
						<span>
							<b>{key}</b>:{" "}
						</span>
					{typeof value === "object" && value !== null ? (
						renderNestedObject(value)
					) : (
						<span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
							{value}
						</span>
					)}
					</ListGroup.Item>
				))}
			</ListGroup>
		);
	};

	const renderManualAddress = (role) => {
		const fields = [
			["Street", "Street address", 100, "address-line1"],
			["PostalCode", "Postal code", 20, "postal-code"],
			["City", "City", 100, "address-level2"],
			["State", "State / region (optional)", 100, "address-level1"],
			["Country", "Country", 100, "country"]
		];
		const purpose = role === "ShippingAddress" ? "shipping" : "billing";

		return fields.map(([field, label, maxLength, autocomplete]) => (
			<Form.Group className="mb-2" controlId={`checkout${role}${field}`} key={field}>
				<Form.Label>
					{renderContent(`shoppingcart.label.address_${field.toLowerCase()}`, label)}
				</Form.Label>
				<Form.Control
					type="text"
					name={`${role}.${field}`}
					value={formFields[role][field]}
					maxLength={maxLength}
					required={field !== "State"}
					autoComplete={`section-checkout-${purpose} ${purpose} ${autocomplete}`}
					onChange={(event) => changeManualAddress(role, field, event.target.value)}
				/>
			</Form.Group>
		));
	};

	const renderAddressSelection = () => {
		if (isLoading || addressesLoading) {
			return <p>{renderContent("shoppingcart.message.loading_addresses", "Loading addresses...")}</p>;
		}

		if (!customerUserId) {
			return (
				<p>
					{renderContent("shoppingcart.message.customer_required", "Sign in with a customer account to place an order.")}{" "}
					<Link to="/signin">{renderContent("shoppingcart.button.signin", "Sign in")}</Link>
				</p>
			);
		}

		if (addresses === null) {
			return (
				<p>
					{renderContent("shoppingcart.message.address_load_failed", "Saved addresses could not be loaded. Refresh this page before continuing.")}
				</p>
			);
		}

		return (
			<Form
				ref={addressFormRef}
				className="border rounded p-3 my-3"
				onSubmit={(event) => event.preventDefault()}
			>
				<fieldset disabled={addressControlsDisabled}>
					<Form.Check
						className="mb-3"
						id="checkoutSameAddress"
						label={renderContent("shoppingcart.label.same_address", "Use the same address for shipping and billing")}
						checked={formFields.UseSameAddress}
						onChange={(event) => changeSameAddress(event.target.checked)}
					/>

					<Form.Group className="mb-3" controlId="checkoutShippingSource">
						<Form.Label>
							{formFields.UseSameAddress
								? renderContent("shoppingcart.label.shared_address", "Shipping and billing address")
								: renderContent("shoppingcart.label.shipping_address", "Shipping address")}
						</Form.Label>

						{(savedShipping || (formFields.UseSameAddress && savedBilling)) && (
							<Form.Select
								value={formFields.ShippingSource}
								onChange={(event) => changeAddressSource("ShippingSource", event.target.value)}
							>
								{savedShipping && (
									<option value="shipping">
										{renderContent("shoppingcart.option.saved_shipping", "Use my saved shipping address")}
									</option>
								)}
								{formFields.UseSameAddress && savedBilling && (
									<option value="billing">
										{renderContent("shoppingcart.option.saved_billing", "Use my saved billing address")}
									</option>
								)}
								<option value="manual">
									{renderContent("shoppingcart.option.manual_address", "Enter an address manually")}
								</option>
							</Form.Select>
						)}
					</Form.Group>

					{formFields.ShippingSource === "manual"
						? renderManualAddress("ShippingAddress")
						: <p>{formatAddress(shippingAddress)}</p>}

					{!formFields.UseSameAddress && (
						<>
							<Form.Group className="mb-3 mt-3" controlId="checkoutBillingSource">
								<Form.Label>
									{renderContent("shoppingcart.label.billing_address", "Billing address")}
								</Form.Label>

								{savedBilling && (
									<Form.Select
										value={formFields.BillingSource}
										onChange={(event) => changeAddressSource("BillingSource", event.target.value)}
									>
										<option value="billing">
											{renderContent("shoppingcart.option.saved_billing", "Use my saved billing address")}
										</option>
										<option value="manual">
											{renderContent("shoppingcart.option.manual_address", "Enter an address manually")}
										</option>
									</Form.Select>
								)}
							</Form.Group>

							{formFields.BillingSource === "manual"
								? renderManualAddress("BillingAddress")
								: <p>{formatAddress(billingAddress)}</p>}
						</>
					)}

					{addressData.ShippingAddress && (
						<Form.Check
							className="mt-3"
							id="checkoutSaveShipping"
							label={savedShipping
								? renderContent("shoppingcart.label.replace_shipping", "Replace my saved shipping address")
								: renderContent("shoppingcart.label.save_shipping", "Save as my shipping address")}
							checked={addressData.SaveShippingAddress}
							onChange={(event) => changeSaveAddress("SaveShippingAddress", event.target.checked)}
						/>
					)}

					{addressData.BillingAddress && (
						<Form.Check
							id="checkoutSaveBilling"
							label={savedBilling
								? renderContent("shoppingcart.label.replace_billing", "Replace my saved billing address")
								: renderContent("shoppingcart.label.save_billing", "Save as my billing address")}
							checked={addressData.SaveBillingAddress}
							onChange={(event) => changeSaveAddress("SaveBillingAddress", event.target.checked)}
						/>
					)}

					{(addressData.SaveShippingAddress || addressData.SaveBillingAddress) && (
						<Form.Group className="my-3" controlId="checkoutCurrentPassword">
							<Form.Label>
								{renderContent("shoppingcart.label.current_password", "Current password")}
							</Form.Label>
							<Form.Control
								type="password"
								name="currentPassword"
								autoComplete="current-password"
								value={formFields.currentPassword}
								maxLength={1024}
								required
								onChange={(event) => setFormFields({
									...formFields,
									currentPassword: event.target.value
								})}
							/>
							<Form.Text>
								{renderContent("shoppingcart.message.password_for_saving", "Your password is required only when saving addresses to your profile.")}
							</Form.Text>
						</Form.Group>
					)}
				</fieldset>

				<Link to="/profile">
					{renderContent("shoppingcart.button.edit_addresses", "Edit saved addresses")}
				</Link>
			</Form>
		);
	};

	const renderShoppingCartItems = () => {
		if (sortedItems) {
			return (
				<ListGroup className="parts-details">
					{sortedItems.map(([partKey, partVal]) => (
						<ListGroup key={partKey} className="mb-4">
							<ListGroup.Item onClick={() => toggleChoosePart(partVal.Name)}>{formatString(partKey)}: <b>{partVal.Name}</b> | <b>{parseFloat(partVal.Price || partVal.totalPrice).toFixed(2)}</b>€ | <b># {partVal.quantity || 1}</b></ListGroup.Item>
								{Object.keys(partVal).map((key, idx) => chosenPart === partVal.Name && (
								<ListGroup.Item onClick={() => toggleChoosePart(partVal.Name)} key={idx}>
									<span>
										<b>{formatString(key)}</b>:{" "}
									</span>
						
									{key === "Image" ? (
										<Image
											src={process.env.PUBLIC_URL + "/product_images/" + partVal[key]}
											alt={partVal.Name}
											className="part-image mb-3"
											style={{ width: "100px", height: "auto" }}
										/>
									) : key === "Url" || key === "Image_Url" ? (
										<a href={partVal[key]} target="_blank" rel="noopener noreferrer">
											{partVal[key]}
										</a>
									//) : partVal.table === "completedBuild" ? (
									) : typeof partVal[key] === "object" && partVal[key] !== null ? (
										renderNestedObject(partVal[key])
									) : (
										<span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
											{partVal[key]}
										</span>
									)}
								</ListGroup.Item>
							))}
							{partKey !== "completedBuild" && (
								<Button className="user-select-button" onClick={() => handleRemoveOneFromCart(partKey)}>
									{renderContent("shoppingcart.button.remove_one", "Remove 1 item from cart")}
								</Button>
							)}
							<Button className="user-select-button" onClick={() => handleRemoveFromCart(partKey)}>
								{renderContent("shoppingcart.button.remove_all", "Remove all items from cart")}
							</Button>
						</ListGroup>
					))}
                    <ListGroup.Item>
                        {(totalPrice && totalPrice > 0) ? (
                            <p>
                                {renderContent("shoppingcart.label.processing_fee", "Processing fee:")} <b>{(processingFee).toFixed(2)}</b>€
                            </p>
                        ) : (
                            <p>{renderContent("shoppingcart.message.no_price", "No price could be calculated!")}</p>
                        )}
                    </ListGroup.Item>
                    <ListGroup.Item>
                        {(totalPrice && totalPrice > 0) ? (
                            <p>
                                {renderContent("shoppingcart.label.total_price", "Total price:")} <b>{(vatPrice+processingFee).toFixed(2)}</b>€ (Incl. VAT 25.5%)
                            </p>
                        ) : (
                            <p>{renderContent("shoppingcart.message.no_price", "No price could be calculated!")}</p>
                        )}
                    </ListGroup.Item>
				</ListGroup>
			);
		} else {
			return <p>{renderContent("shoppingcart.message.error", "Something went wrong!")}</p>;
		}
	};


	return (
		<div>
			<Button className="user-select-button" onClick={() => handleClearCart()}>
				{renderContent("shoppingcart.button.clear_cart", "Clear Cart")}
			</Button>
			{renderAddressSelection()}
			{renderShoppingCartItems()}
			
			{allCurrentItems && (
				 <>
				<Button className="user-select-button" onClick={() => handleSubmit("payment")} disabled={checkoutDisabled}>
					{renderContent("shoppingcart.button.proceed", "Place order and pay")}
				</Button>
				<Button className="user-select-button" onClick={() => handleSubmit("nopayment")} disabled={checkoutDisabled}>
					{renderContent("shoppingcart.button.proceed_nopay", "Place order, pay later")}
				</Button>
				</>
			)}
			{showPaymentForm && clientSecret && (
				<PaymentForm
					clientSecret={clientSecret}
					onPaymentSuccess={handlePaymentResult}
					onPaymentFailure={handlePaymentResult}
					onCancel={cancelPayment}
				/>
			)}
			{showConfirmOrder && currentOrder && (
				<div>
				<Button onClick={() => handlePaymentResult(null)}>
					{renderContent("shoppingcart.button.confirm_nopay", "Confirm order")}
				</Button>
				<Button onClick={() => cancelOrder()}>
					{renderContent("shoppingcart.button.decline_nopay", "Decline order")}
				</Button>
				</div>
			)}
			<br />
			<br />
			<br />
			
		</div>
	);
};

export default ShoppingCart;
