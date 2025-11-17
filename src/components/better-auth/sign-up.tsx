"use client";

import { Button } from "~/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { useState } from "react";
import Loader2 from "~icons/lucide/loader";
// import X from "~icons/lucide/x";

import { signUp, signIn } from "~/lib/auth-client";
import { toast } from "sonner";
import { useRouter } from "~/hooks/use-router";
import { FieldSeparator, Field, FieldDescription, FieldGroup, FieldLabel } from "../ui/field";
import { Link } from "@tanstack/react-router";
import GithubIcon from "~icons/simple-icons/github";

export default function SignUp() {
	// const [firstName, setFirstName] = useState("");
	// const [lastName, setLastName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [passwordConfirmation, setPasswordConfirmation] = useState("");
	// const [image, setImage] = useState<File | null>(null);
	// const [imagePreview, setImagePreview] = useState<string | null>(null);
	const router = useRouter();
	const [loading, setLoading] = useState(false);

	/* const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			setImage(file);
			const reader = new FileReader();
			reader.onloadend = () => {
				setImagePreview(reader.result as string);
			};
			reader.readAsDataURL(file);
		}
	}; */

	return (
		<Card className="max-w-md mx-auto">
			<CardHeader>
				<CardTitle className="text-lg md:text-xl">Sign Up</CardTitle>
				<CardDescription className="text-xs md:text-sm">
					Enter your information to create an account
				</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="space-y-6">
					<FieldGroup className="gap-6">
						{/* <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<Field>
								<FieldLabel htmlFor="first-name">First name</FieldLabel>
								<Input
									id="first-name"
									placeholder="Max"
									required
									onChange={(e) => {
										setFirstName(e.target.value);
									}}
									value={firstName}
								/>
							</Field>
							<Field>
								<FieldLabel htmlFor="last-name">Last name</FieldLabel>
								<Input
									id="last-name"
									placeholder="Robinson"
									required
									onChange={(e) => {
										setLastName(e.target.value);
									}}
									value={lastName}
								/>
							</Field>
						</div> */}

						<Field>
							<FieldLabel htmlFor="email">Email</FieldLabel>
							<Input
								id="email"
								type="email"
								placeholder="m@example.com"
								required
								onChange={(e) => {
									setEmail(e.target.value);
								}}
								value={email}
							/>
						</Field>

						<Field>
							<FieldLabel htmlFor="password">Password</FieldLabel>
							<Input
								id="password"
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								autoComplete="new-password"
								placeholder="Password"
							/>
						</Field>

						<Field>
							<FieldLabel htmlFor="password_confirmation">Confirm Password</FieldLabel>
							<Input
								id="password_confirmation"
								type="password"
								value={passwordConfirmation}
								onChange={(e) => setPasswordConfirmation(e.target.value)}
								autoComplete="new-password"
								placeholder="Confirm Password"
							/>
						</Field>

						{/* <Field>
							<FieldLabel htmlFor="image">Profile Image (optional)</FieldLabel>
							<div className="flex items-end gap-4">
								{imagePreview && (
									<div className="relative w-16 h-16 rounded-sm overflow-hidden">
										<img
											src={imagePreview}
											alt="Profile preview"
											className="w-full h-full object-cover"
										/>
									</div>
								)}
								<div className="flex items-center gap-2 w-full">
									<Input
										id="image"
										type="file"
										accept="image/*"
										onChange={handleImageChange}
										className="w-full"
									/>
									{imagePreview && (
										<X
											className="cursor-pointer w-4 h-4"
											onClick={() => {
												setImage(null);
												setImagePreview(null);
											}}
										/>
									)}
								</div>
							</div>
						</Field> */}

						<Field>
							<Button
								type="submit"
								className="w-full"
								disabled={loading}
								onClick={async () => {
									await signUp.email({
										email,
										password,
										name: `${email}`, // `${firstName} ${lastName}`,
										image: undefined, // image ? await convertImageToBase64(image) : "",
										callbackURL: "/dashboard/overview",
										fetchOptions: {
											onResponse: () => {
												setLoading(false);
											},
											onRequest: () => {
												setLoading(true);
											},
											onError: (ctx) => {
												toast.error(ctx.error.message);
											},
											onSuccess: async () => {
												router.push("/dashboard/overview");
											},
										},
									});
								}}
							>
								{loading ? (
									<Loader2 className="w-4 h-4 animate-spin" />
								) : (
									"Create an account"
								)}
							</Button>
						</Field>

						<FieldSeparator>Or continue with</FieldSeparator>
						<Field>
							<Button
								variant="outline"
								type="button"
								className="w-full gap-2"
								disabled={loading}
								onClick={async () => {
									setLoading(true);
									try {
										await signIn.social({
											provider: "github",
											callbackURL: "/dashboard/overview",
										});
									} catch (error) {
										toast.error(
											error instanceof Error ? error.message : "Failed to sign in with GitHub",
										);
									} finally {
										setLoading(false);
									}
								}}
							>
								<GithubIcon className="w-4 h-4" />
								<span className="translate-y-px">Sign up with GitHub</span>
							</Button>
							<FieldDescription className="px-6 text-center">
								Already have an account? <Link to="/sign-in">Sign in</Link>
							</FieldDescription>
						</Field>
					</FieldGroup>
				</div>
			</CardContent>
		</Card>
	);
}
