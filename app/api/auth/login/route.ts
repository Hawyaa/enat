import { NextResponse } from "next/server";
import { supabase } from "@/services/supabase";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
  try {
    const { phone, password } = await req.json();

    if (!phone || !password) {
      return NextResponse.json(
        { error: "Phone and password required" },
        { status: 400 }
      );
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("id, nickname, phone, password")
      .eq("phone", phone)
      .single();

    if (error || !user) {
      return NextResponse.json(
        { error: "Invalid phone or password" },
        { status: 401 }
      );
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return NextResponse.json(
        { error: "Invalid phone or password" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      message: "Login successful",
      user: {
        id: user.id,
        nickname: user.nickname,
        phone: user.phone,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Server error during authentication" },
      { status: 500 }
    );
  }
}