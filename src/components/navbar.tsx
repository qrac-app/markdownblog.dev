"use client";

import ChevronDownIcon from "~icons/lucide/chevron-down";
import XIcon from "~icons/lucide/x";
import React from "react";

import { cn } from "~/lib/utils";
import { useSession, isSignedIn } from "~/lib/auth-client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion";
import { Button } from "~/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "~/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "~/components/ui/sheet";
import { Link } from "@tanstack/react-router";

const NAV_LOGO = {
  url: "https://merginit.com",
  src: "https://merginit.com/favicon.png",
  alt: "logo",
  title: "merginit.com",
};

const NAV_ITEMS = [
  {
    name: "Product",
    link: "/",
    hasSubmenu: true,
    submenu: [
      /* {
        title: "About",
        href: "/about",
        description:
          `What even is "Markdown Blog".`,
      },
      {
        title: "Demo",
        href: "/demo",
        description: "A live demo of how the tool works.",
      },
      {
        title: "Changelog",
        href: "/changelog",
        description:
          "Read about the latest features and updates for Markdown Blog.",
      }, */
      {
        title: "Pricing",
        href: "/pricing",
        description: "Pricing plans for Markdown Blog.",
      },
    ],
  },
  {
    name: "Blog",
    link: "/blog",
  },
];

export default function Navigation() {
  const { data: session } = useSession();
  const isLoggedIn = isSignedIn(session);

  return (
    <>
      <MobileNav isLoggedIn={isLoggedIn} />
      <section className="bg-muted sticky top-0 z-50 mx-auto hidden md:flex max-w-full items-center justify-between border border-t-0 px-6 py-3 md:w-fit md:rounded-b-2xl lg:gap-4">
        <a href={NAV_LOGO.url} className="hidden md:flex items-center gap-1">
          <img src={NAV_LOGO.src} className="max-h-7" alt={NAV_LOGO.alt} />
        </a>

        <NavigationMenu className="hidden md:flex" viewport={false}>
          <NavigationMenuList className="h-full w-full">
            {NAV_ITEMS.map((item, index) =>
              item.hasSubmenu ? (
                <NavigationMenuItem key={index} className="rounded-2xl">
                  <NavigationMenuTrigger className="bg-transparent px-2 py-1.5 text-xs h-auto border border-transparent hover:bg-background/50! hover:text-foreground! hover:border-border/50 data-[state=open]:bg-background/50! data-[state=open]:text-foreground! data-[state=open]:border-border/50">
                    {item.name}
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="rounded-2xl">
                    <ul
                      className={cn(
                        "grid gap-2 p-2",
                        item.name === "Resources"
                          ? "w-[300px] md:w-[350px] md:grid-cols-2 lg:w-[400px]"
                          : "md:w-[150px] lg:w-[200px]",
                      )}
                    >
                      {item.submenu.map((sub, i) => (
                        <ListItem
                          key={sub.title || i}
                          title={sub.title}
                          href={sub.href}
                        >
                          {sub.description}
                        </ListItem>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              ) : (
                <NavigationMenuItem key={index}>
                  <NavigationMenuLink asChild>
                    <Link
                      to={item.link}
                      className={cn(
                        navigationMenuTriggerStyle(),
                        "bg-transparent px-3 py-1.5 text-xs h-auto border border-transparent hover:bg-background/50! hover:text-foreground! hover:border-border/50",
                      )}
                    >
                      {item.name}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ),
            )}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="hidden md:block">
          <Button
            asChild
            variant="outline"
            className="h-auto rounded-lg px-3 py-1.5 text-xs"
          >
            <Link to={isLoggedIn ? "/dashboard" : "/sign-in"}>
              {isLoggedIn ? "Dashboard" : "Log in"}
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
};

type ListItemProps = {
  title: string
  href: string
  children?: React.ReactNode
} & Omit<React.ComponentPropsWithoutRef<typeof Link>, "to" | "children">

const ListItem = React.forwardRef<
  React.ElementRef<typeof Link>,
  ListItemProps
>(({ className, title, children, href, ...props }, ref) => {
  return (
    <li>
      <NavigationMenuLink asChild>
        <Link
          ref={ref}
          to={href}
          className={cn(
            "hover:bg-secondary hover:text-accent-foreground focus:bg-secondary focus:text-accent-foreground block select-none space-y-1 rounded-md p-2 text-xs leading-none no-underline outline-none transition-colors duration-150 ease-out",
            className,
          )}
          {...props}
        >
          <div className="text-xs font-medium leading-none">{title}</div>
          <p className="text-muted-foreground line-clamp-2 text-xs leading-snug">
            {children}
          </p>
        </Link>
      </NavigationMenuLink>
    </li>
  );
});
ListItem.displayName = "ListItem";

type MobileNavProps = {
  isLoggedIn: boolean;
};

const MobileNav: React.FC<MobileNavProps> = ({ isLoggedIn }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            className="fixed top-0 right-0 z-40 rounded-bl-xl border border-border bg-background/90 px-3 py-2 shadow-sm -mt-0.5"
          >
            {open ? (
              <XIcon className="text-foreground size-5" />
            ) : (
              <ChevronDownIcon className="text-foreground size-5" />
            )}
          </button>
        </SheetTrigger>

        <SheetContent
          side="top"
          className="inset-x-0 top-0 h-screen w-screen p-0 border-none rounded-none bg-background/95 backdrop-blur-md"
        >
          <div className="flex justify-end p-4 border-b border-border">
            <SheetClose className="ring-offset-background focus:ring-ring rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none p-2">
              <XIcon className="size-4" />
              <span className="sr-only">Close</span>
            </SheetClose>
          </div>
          <nav className="text-foreground w-full pt-2 pb-2">
            <ul className="w-full px-4">
              {NAV_ITEMS.map((navItem, idx) =>
                navItem.hasSubmenu ? (
                  <li key={idx} className="w-full">
                    <Accordion type="single" collapsible className="w-full">
                      <AccordionItem
                        value={navItem.name}
                        className="border-b border-border"
                      >
                        <AccordionTrigger className="px-4 py-3 text-sm hover:bg-secondary hover:no-underline transition-colors duration-150 ease-out">
                          <span className="text-foreground">{navItem.name}</span>
                        </AccordionTrigger>
                        <AccordionContent>
                          <ul className="py-1">
                            {navItem.submenu?.map((sub, subIdx) => (
                              <li key={sub.title || subIdx} className="w-full">
                                <SheetClose asChild>
                                  <Link
                                    to={sub.href}
                                    className="block w-full px-6 py-3 text-sm rounded-md hover:bg-secondary transition-colors duration-150 ease-out"
                                  >
                                    {sub.title}
                                  </Link>
                                </SheetClose>
                              </li>
                            ))}
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </li>
                ) : (
                  <li key={idx} className="w-full">
                    <SheetClose asChild>
                      <Link
                        to={navItem.link}
                        className="block w-full px-4 py-3 text-sm rounded-md hover:bg-secondary transition-colors duration-150 ease-out"
                      >
                        {navItem.name}
                      </Link>
                    </SheetClose>
                  </li>
                ),
              )}
            </ul>

            <div className="px-4 py-3">
              <SheetClose asChild>
                <Button asChild variant="secondary" className="h-9 w-full text-sm">
                  <Link to={isLoggedIn ? "/dashboard" : "/sign-in"}>
                    {isLoggedIn ? "Dashboard" : "Log in"}
                  </Link>
                </Button>
              </SheetClose>
            </div>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
};
